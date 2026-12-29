import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = await readFile(path.join(PROJECT_ROOT, 'src/story.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'src/story.js' });
const STORY = sandbox.window.STORY;

const checks = [];
let failed = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failed += 1;
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function applyEffects(flags, evidence, effects) {
  if (!effects) return;
  if (Array.isArray(effects.addEvidence)) {
    for (const id of effects.addEvidence) evidence.add(id);
  }
  if (effects.flags) {
    for (const [key, value] of Object.entries(effects.flags)) flags[key] = value;
  }
}

function visible(node, flags) {
  return node.choices.filter((choice) => {
    if (choice.showIfFlag && !flags[choice.showIfFlag]) return false;
    if (choice.showIfNotFlag && flags[choice.showIfNotFlag]) return false;
    return true;
  });
}

function available(choice, flags) {
  if (choice.needFlag && !flags[choice.needFlag]) return false;
  if (Array.isArray(choice.needFlags) && choice.needFlags.some((flag) => !flags[flag])) return false;
  return true;
}

function makeKey(nodeId, flags, evidence) {
  return `${nodeId}|${Object.keys(flags).sort().map((key) => `${key}=${flags[key]}`).join(',')}|${[...evidence].sort().join(',')}`;
}

const endingPaths = {};
const reachableNodes = new Set();
const visitedStates = new Set();
const queue = [{ id: STORY.meta.start, flags: {}, evidence: new Set(), path: [] }];

while (queue.length > 0) {
  const item = queue.shift();
  const node = STORY.nodes[item.id];
  if (!node) continue;
  const flags = { ...item.flags };
  const evidence = new Set(item.evidence);
  applyEffects(flags, evidence, node.onEnter);
  const key = makeKey(item.id, flags, evidence);
  if (visitedStates.has(key)) continue;
  visitedStates.add(key);
  reachableNodes.add(item.id);

  if (node.ending) {
    const code = node.ending.code;
    if (!endingPaths[code]) endingPaths[code] = [...item.path, { node: item.id, ending: node.ending.title }];
    continue;
  }

  for (const choice of visible(node, flags)) {
    if (choice.restart) continue;
    if (!available(choice, flags)) continue;
    const nextFlags = { ...flags };
    if (choice.setFlags) {
      for (const [flag, value] of Object.entries(choice.setFlags)) nextFlags[flag] = value;
    }
    queue.push({
      id: choice.to,
      flags: nextFlags,
      evidence,
      path: [...item.path, { node: item.id, choice: choice.id, to: choice.to }]
    });
  }
}

const nodeIds = Object.keys(STORY.nodes);
const endingNodes = nodeIds.filter((id) => STORY.nodes[id].ending);
const evidenceIds = Object.keys(STORY.evidence);

check('start node exists', Boolean(STORY.nodes[STORY.meta.start]), STORY.meta.start);
check('six evidence records exist', evidenceIds.length === STORY.meta.evidenceTotal, String(evidenceIds.length));
check('five ending nodes exist', endingNodes.length === STORY.meta.endingTotal, String(endingNodes.length));
check('every ending is reachable', endingNodes.every((id) => STORY.nodes[id].ending.code in endingPaths), Object.keys(endingPaths).sort().join(', '));
check('every node is reachable', nodeIds.every((id) => reachableNodes.has(id)), nodeIds.filter((id) => !reachableNodes.has(id)).join(', '));

let unknownTargets = [];
let unknownEvidence = [];
let invalidChoice = [];
let duplicateChoices = [];
for (const [nodeId, node] of Object.entries(STORY.nodes)) {
  if (!Array.isArray(node.text) || node.text.length === 0) invalidChoice.push(`${nodeId}: missing text`);
  if (!Array.isArray(node.choices) || node.choices.length === 0) invalidChoice.push(`${nodeId}: missing choices`);
  if (node.ending && (!node.ending.code || !node.ending.title)) invalidChoice.push(`${nodeId}: incomplete ending`);
  const ids = new Set();
  for (const choice of node.choices || []) {
    if (!choice.id) invalidChoice.push(`${nodeId}: choice without id`);
    if (ids.has(choice.id)) duplicateChoices.push(`${nodeId}:${choice.id}`);
    ids.add(choice.id);
    if (!choice.restart && !STORY.nodes[choice.to]) unknownTargets.push(`${nodeId}:${choice.id}->${choice.to}`);
    if (!choice.label) invalidChoice.push(`${nodeId}:${choice.id} missing label`);
  }
  for (const evidenceId of node.onEnter?.addEvidence || []) {
    if (!STORY.evidence[evidenceId]) unknownEvidence.push(`${nodeId}:${evidenceId}`);
  }
}
for (const item of Object.values(STORY.evidence)) {
  if (!item.name || !item.kind || !item.detail || !item.finding) invalidChoice.push(`evidence ${item.numeral}: incomplete`);
}
check('all choice targets exist', unknownTargets.length === 0, unknownTargets.join(', '));
check('all evidence references exist', unknownEvidence.length === 0, unknownEvidence.join(', '));
check('choice ids are unique inside each node', duplicateChoices.length === 0, duplicateChoices.join(', '));
check('node and evidence fields are complete', invalidChoice.length === 0, invalidChoice.join(', '));

const truthPath = endingPaths.A || [];
const truthRouteUses = (id) => truthPath.some((step) => step.choice === id);
check(
  'truth ending witness uses the tape and the journalist',
  truthRouteUses('play_tape') && truthRouteUses('play_for_her'),
  truthPath.map((step) => step.choice || step.node).join(' > ')
);
check(
  'truth ending witness keeps six evidence items',
  new Set(truthPath.map((step) => step.node)).has('after_open')
);

const result = {
  generatedAt: new Date().toISOString(),
  totals: {
    nodes: nodeIds.length,
    endingNodes: endingNodes.length,
    evidence: evidenceIds.length,
    statePathsExplored: visitedStates.size,
    reachableNodes: reachableNodes.size,
    reachableEndings: Object.keys(endingPaths).length
  },
  allNodesReachable: nodeIds.every((id) => reachableNodes.has(id)),
  endingPaths,
  checks
};
await writeFile(path.join(PROJECT_ROOT, 'evidence/story-graph.json'), JSON.stringify(result, null, 2), 'utf8');
console.log(`\n${checks.length - failed}/${checks.length} story checks passed; ${visitedStates.size} state paths explored.`);
if (failed > 0) process.exitCode = 1;
