import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const checks = [];
let failed = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failed += 1;
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function run(command, args, options = {}) {
  try {
    return execFileSync(command, args, {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      ...options
    }).trim();
  } catch (error) {
    if (options.allowFailure) return null;
    throw error;
  }
}

async function exists(relative) {
  try {
    await stat(path.join(PROJECT_ROOT, relative));
    return true;
  } catch {
    return false;
  }
}

async function text(relative) {
  return readFile(path.join(PROJECT_ROOT, relative), 'utf8');
}

async function json(relative) {
  return JSON.parse(await text(relative));
}

async function sha256(relative) {
  const content = await readFile(path.join(PROJECT_ROOT, relative));
  return createHash('sha256').update(content).digest('hex');
}

async function walk(relativeDir, filter = () => true) {
  const base = path.join(PROJECT_ROOT, relativeDir);
  const out = [];
  async function visit(directory, prefix) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'frames' || entry.name === 'node_modules' || entry.name === '.git') continue;
        await visit(absolute, relative);
      } else if (entry.isFile() && filter(relative)) {
        out.push(relative);
      }
    }
  }
  await visit(base, relativeDir);
  return out.sort();
}

function ffprobeDuration(relative) {
  const output = run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=nw=1:nk=1',
    path.join(PROJECT_ROOT, relative)
  ]);
  return Number.parseFloat(output);
}

const EXPECTED = [
  {
    dir: 'v1.0.0-truth',
    version: 'v1.0.0',
    route: 'truth',
    finalPhase: 'ending',
    finalScene: 'ending_truth',
    ending: 'A',
    inputs: 17,
    acceptedInputs: 17,
    evidence: 6,
    flags: ['heardTape', 'journalistInformed']
  },
  {
    dir: 'v1.0.0-silence',
    version: 'v1.0.0',
    route: 'silence',
    finalPhase: 'ending',
    finalScene: 'ending_silence',
    ending: 'D',
    inputs: 7,
    acceptedInputs: 7,
    evidence: 6,
    flags: []
  },
  {
    dir: 'v0.9.0-key-repeat-bug',
    version: 'v0.9.0',
    route: 'bug',
    finalPhase: 'playing',
    finalScene: 'after_open',
    ending: null,
    inputs: 5,
    acceptedInputs: 5,
    evidence: 6,
    flags: [],
    bug: 'skipped'
  },
  {
    dir: 'v1.0.0-key-repeat-fixed',
    version: 'v1.0.0',
    route: 'bug',
    finalPhase: 'playing',
    finalScene: 'open_box',
    ending: null,
    inputs: 5,
    acceptedInputs: 4,
    evidence: 6,
    flags: [],
    bug: 'fixed'
  }
];

try {
  // Versions and code structure
  check('index.html exists', await exists('index.html'));
  const mainSource = await text('src/main.js');
  check('game reports v1.0.0', /const VERSION = 'v1\.0\.0';/.test(mainSource));
  check('input lock is 300ms', /const INPUT_LOCK_MS = 300;/.test(mainSource));
  check('keyboard handler ignores event.repeat', /!event\.repeat/.test(mainSource));
  check(
    'all required runtime files exist',
    (
      await Promise.all([
        exists('index.html'),
        exists('src/story.js'),
        exists('src/style.css'),
        exists('src/main.js'),
        exists('src/assets/harbor.svg'),
        exists('README.md'),
        exists('LICENSE'),
        exists('LICENSES/CC-BY-4.0.txt'),
        exists('LICENSES/NOTICE.md'),
        exists('docs/design-draft.md'),
        exists('docs/delivery-spec.md'),
        exists('docs/playtest-review.md'),
        exists('docs/rights-and-sources.md'),
        exists('docs/review-index.json'),
        exists('docs/changelog.md'),
        exists('package.json'),
        exists('tools/playtest.mjs'),
        exists('tools/story-check.mjs'),
        exists('tools/check.mjs')
      ])
    ).every(Boolean)
  );

  const packageJson = await json('package.json');
  check('package version is 1.0.0', packageJson.version === '1.0.0', packageJson.version);
  check(
    'no runtime npm dependencies',
    !packageJson.dependencies || Object.keys(packageJson.dependencies).length === 0
  );
  check(
    'no dev dependencies required',
    !packageJson.devDependencies || Object.keys(packageJson.devDependencies).length === 0
  );

  const runtimeFiles = ['index.html', 'src/main.js', 'src/story.js', 'src/style.css'];
  const networkHits = [];
  for (const file of runtimeFiles) {
    const content = await text(file);
    if (/https?:\/\//i.test(content) || /\bfetch\s*\(/.test(content) || /XMLHttpRequest|WebSocket/.test(content)) {
      networkHits.push(file);
    }
  }
  check('runtime files have no external URL, fetch, WebSocket or XHR', networkHits.length === 0, networkHits.join(', '));

  const svgNetworkHits = [];
  for (const file of await walk('src/assets')) {
    if (!file.toLowerCase().endsWith('.svg')) continue;
    const content = await text(file);
    const withoutNamespace = content.replace(/xmlns(?::\w+)?="http:\/\/www\.w3\.org\/[^"]+"/g, '');
    if (
      /https?:\/\//i.test(withoutNamespace) ||
      /\b(?:href|xlink:href)\s*=/i.test(withoutNamespace) ||
      /<script\b|<image\b/i.test(withoutNamespace)
    ) {
      svgNetworkHits.push(file);
    }
  }
  check('SVG assets have no remote references, scripts or embedded images', svgNetworkHits.length === 0, svgNetworkHits.join(', '));

  const publicFiles = [
    ...(await walk('src')),
    ...(await walk('docs')),
    ...(await walk('tools')),
    ...(await walk('evidence', (file) => !file.includes('/frames/')))
  ];
  const internalHits = [];
  for (const file of publicFiles) {
    if (!/\.(md|json|js|mjs|css|html|txt)$/i.test(file)) continue;
    if (file === 'tools/check.mjs') continue;
    const content = await text(file);
    if (/C:\\Users\\|C:\/Users\/|ClawHunt-Control|ClawHunt-DSH/.test(content)) internalHits.push(file);
  }
  check('public text files contain no local workspace paths', internalHits.length === 0, internalHits.join(', '));

  const secretHits = [];
  for (const file of publicFiles) {
    if (!/\.(md|json|js|mjs|css|html|txt)$/i.test(file)) continue;
    const content = await text(file);
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[po]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}/.test(content)) {
      secretHits.push(file);
    }
  }
  check('public text files contain no private keys or GitHub tokens', secretHits.length === 0, secretHits.join(', '));

  // Git versions
  const tags = run('git', ['tag', '--list']).split(/\r?\n/).filter(Boolean).sort();
  check('git tags v0.9.0 and v1.0.0 exist', ['v0.9.0', 'v1.0.0'].every((tag) => tags.includes(tag)), tags.join(', '));
  const gameDiff = run('git', ['diff', '--name-only', 'v1.0.0', 'HEAD', '--', 'index.html', 'src']).trim();
  check('game files match the v1.0.0 tag', gameDiff.length === 0, gameDiff || 'no differences');
  const worktreeGame = run('git', ['status', '--porcelain', '--', 'index.html', 'src']).trim();
  check('game files are committed', worktreeGame.length === 0, worktreeGame || 'clean');
  const v090Main = run('git', ['show', 'v0.9.0:src/main.js']);
  check(
    'v0.9.0 baseline has the pre-fix input behavior',
    /const VERSION = 'v0\.9\.0';/.test(v090Main) && /const INPUT_LOCK_MS = 0;/.test(v090Main)
  );
  const v100Main = run('git', ['show', 'v1.0.0:src/main.js']);
  check(
    'v1.0.0 tag has the fixed input behavior',
    /const VERSION = 'v1\.0\.0';/.test(v100Main) &&
      /const INPUT_LOCK_MS = 300;/.test(v100Main) &&
      /!event\.repeat/.test(v100Main)
  );

  // Story graph
  check('story graph evidence exists', await exists('evidence/story-graph.json'));
  const graph = await json('evidence/story-graph.json');
  check('story graph reaches five endings', graph.totals?.reachableEndings === 5, String(graph.totals?.reachableEndings));
  check('story graph reaches every node', graph.allNodesReachable === true);
  check('story graph reaches truth with tape and journalist', Boolean(graph.endingPaths?.A), JSON.stringify(graph.endingPaths?.A?.map((step) => step.choice).filter(Boolean)));

  // Evidence validation
  for (const expected of EXPECTED) {
    const base = `evidence/${expected.dir}`;
    const summaryPath = `${base}/summary.json`;
    const timelinePath = `${base}/timeline.jsonl`;
    check(`${expected.dir}: summary and timeline exist`, (await exists(summaryPath)) && (await exists(timelinePath)));
    if (!(await exists(summaryPath))) continue;

    const summary = await json(summaryPath);
    const timelineRaw = (await text(timelinePath)).split(/\r?\n/).filter(Boolean);
    const timeline = timelineRaw.map((line) => JSON.parse(line));
    const inputs = timeline.filter((entry) => entry.type === 'input');
    const stateEntries = timeline.filter((entry) => entry.type === 'state');

    check(`${expected.dir}: version is ${expected.version}`, summary.version === expected.version, summary.version);
    check(`${expected.dir}: route is ${expected.route}`, summary.route === expected.route, summary.route);
    check(`${expected.dir}: final phase is ${expected.finalPhase}`, summary.finalState?.phase === expected.finalPhase, summary.finalState?.phase);
    check(`${expected.dir}: final scene is ${expected.finalScene}`, summary.finalState?.scene === expected.finalScene, summary.finalState?.scene);
    if (expected.ending) {
      check(`${expected.dir}: final ending is ${expected.ending}`, summary.finalState?.ending?.code === expected.ending, summary.finalState?.ending?.code);
    }
    check(`${expected.dir}: no console errors`, summary.consoleErrors?.length === 0);
    check(`${expected.dir}: no abort reason`, summary.abortReason === null, String(summary.abortReason));
    check(`${expected.dir}: input count matches`, inputs.length === summary.counts.inputs, `${inputs.length} vs ${summary.counts.inputs}`);
    check(`${expected.dir}: expected input count ${expected.inputs}`, inputs.length === expected.inputs, String(inputs.length));
    check(`${expected.dir}: accepted input count is ${expected.acceptedInputs}`, summary.finalState?.inputs === expected.acceptedInputs, String(summary.finalState?.inputs));
    check(`${expected.dir}: state snapshot count matches`, stateEntries.length === summary.counts.stateSnapshots, `${stateEntries.length} vs ${summary.counts.stateSnapshots}`);
    check(`${expected.dir}: final evidence count is ${expected.evidence}`, summary.finalState?.evidence?.length === expected.evidence, String(summary.finalState?.evidence?.length));
    check(
      `${expected.dir}: input sequence is contiguous`,
      inputs.every((entry, index) => entry.n === index + 1)
    );
    check(
      `${expected.dir}: every input has before and after state`,
      inputs.every((entry) => entry.before && entry.after && entry.wallMs)
    );
    check(
      `${expected.dir}: every input has non-empty scene states`,
      inputs.every((entry) => entry.after.phase && entry.after.scene !== null)
    );
    check(
      `${expected.dir}: start input goes menu -> playing`,
      inputs[0]?.before?.phase === 'menu' && inputs[0]?.after?.phase === 'playing'
    );
    check(
      `${expected.dir}: final input after-state matches final summary state`,
      inputs.at(-1)?.after?.scene === summary.finalState?.scene &&
        inputs.at(-1)?.after?.inputs === summary.finalState?.inputs
    );
    check(
      `${expected.dir}: state snapshots include final state`,
      stateEntries.at(-1)?.reason === 'final'
    );
    for (const flag of expected.flags || []) {
      check(`${expected.dir}: final flag ${flag} is true`, summary.finalState?.flags?.[flag] === true);
    }

    if (expected.bug === 'skipped') {
      const proof = summary.bugProof?.proof;
      check(
        `${expected.dir}: bug proof shows repeated key skipped a scene`,
        proof?.afterSecondScene === 'after_open' &&
          proof?.secondAction === 'continue' &&
          proof?.afterSecondInputs === 5 &&
          proof?.repeatedKeySkippedScene === true,
        JSON.stringify(proof)
      );
    }
    if (expected.bug === 'fixed') {
      const proof = summary.bugProof?.proof;
      check(
        `${expected.dir}: fixed proof shows repeated key stayed in open_box`,
        proof?.afterSecondScene === 'open_box' &&
          proof?.afterSecondInputs === 4 &&
          proof?.repeatedKeySkippedScene === false,
        JSON.stringify(proof)
      );
    }

    check(`${expected.dir}: trajectory.mp4 exists`, await exists(`${base}/trajectory.mp4`));
    check(`${expected.dir}: frames.json exists`, await exists(`${base}/frames.json`));
    if (await exists(`${base}/trajectory.mp4`)) {
      const duration = ffprobeDuration(`${base}/trajectory.mp4`);
      const nominal = summary.video?.encoding?.nominalDurationSeconds;
      check(
        `${expected.dir}: video duration matches 30fps frame count`,
        Number.isFinite(duration) && Math.abs(duration - nominal) <= 1 / 30 + 0.002,
        `video=${duration}, nominal=${nominal}`
      );
      check(
        `${expected.dir}: video duration is within one frame of timestamp span`,
        Math.abs(duration - summary.video.durationSeconds) <= 1 / 30 + 0.002,
        `video=${duration}, span=${summary.video.durationSeconds}`
      );
    }
    if (await exists(`${base}/frames.json`)) {
      const frames = await json(`${base}/frames.json`);
      check(
        `${expected.dir}: frame metadata count matches summary`,
        frames.frames?.length === summary.counts.frames,
        `${frames.frames?.length} vs ${summary.counts.frames}`
      );
      check(
        `${expected.dir}: frame metadata has start/end timestamps`,
        Number.isFinite(summary.video?.startEpochMs) && Number.isFinite(summary.video?.endEpochMs)
      );
    }
    check(
      `${expected.dir}: input video offsets count matches inputs`,
      summary.alignment?.inputVideoOffsets?.length === inputs.length
    );
    const screenshots = summary.artifacts?.screenshots || [];
    check(
      `${expected.dir}: listed screenshots exist`,
      screenshots.length > 0 && (await Promise.all(screenshots.map((file) => exists(`${base}/${file}`)))).every(Boolean),
      screenshots.join(', ')
    );
  }

  // Review index consistency
  const review = await json('docs/review-index.json');
  check(
    'review index lists BUG-001 as fixed from v0.9.0 to v1.0.0',
    review.findings?.some(
      (finding) =>
        finding.id === 'BUG-001' &&
        finding.status === 'fixed' &&
        finding.affects?.includes('v0.9.0') &&
        finding.fixedIn === 'v1.0.0'
    )
  );
  check('review index records the automated reviewer as non-human', review.reviewer?.human === false);

  // Source manifest
  const manifestFiles = [];
  const groups = [
    {
      prefix: 'src',
      source: '本代理原创；叙事文本、引擎、样式与 SVG',
      licenseFor: (file) =>
        file === 'src/story.js' || file.endsWith('.svg') ? 'CC BY 4.0' : 'MIT'
    },
    {
      prefix: 'docs',
      source: '本代理原创说明、索引与校验结果',
      licenseFor: () => 'CC BY 4.0'
    },
    {
      prefix: 'tools',
      source: '本代理原创采集与校验工具',
      licenseFor: () => 'MIT'
    },
    {
      prefix: 'evidence',
      source: '由本项目代码与工具运行产生',
      licenseFor: () => 'CC BY 4.0'
    }
  ];
  for (const group of groups) {
    const files = await walk(group.prefix, (file) => {
      if (file.endsWith('/frames.concat.txt')) return false;
      if (file === 'docs/source-manifest.json') return false;
      if (file === 'evidence/verification.json' || file === 'evidence/source-manifest.json') return false;
      if (file.endsWith('/error.png')) return false;
      return true;
    });
    for (const file of files) {
      manifestFiles.push({
        path: file,
        bytes: (await stat(path.join(PROJECT_ROOT, file))).size,
        sha256: await sha256(file),
        source: group.source,
        license: group.licenseFor(file)
      });
    }
  }
  for (const rootFile of ['index.html', 'README.md', 'LICENSE', 'LICENSES/CC-BY-4.0.txt', 'LICENSES/NOTICE.md', 'package.json']) {
    if (await exists(rootFile)) {
      manifestFiles.push({
        path: rootFile,
        bytes: (await stat(path.join(PROJECT_ROOT, rootFile))).size,
        sha256: await sha256(rootFile),
        source: '本代理原创；标准许可文本除外',
        license: rootFile === 'index.html' || rootFile === 'package.json' ? 'MIT' : rootFile === 'LICENSE' ? 'MIT' : 'CC BY 4.0'
      });
    }
  }
  manifestFiles.sort((left, right) => left.path.localeCompare(right.path));

  const v090Commit = run('git', ['rev-parse', 'v0.9.0^{commit}']);
  const v100Commit = run('git', ['rev-parse', 'v1.0.0^{commit}']);
  const manifest = {
    generatedAt: new Date().toISOString(),
    project: '退潮档案 / The Ebb File',
    version: 'v1.0.0',
    tags: { v0_9_0: v090Commit, v1_0_0: v100Commit },
    sourcePolicy:
      '全部游戏代码、叙事、SVG、文档和录制由本代理原创或由本项目工具生成；运行时无第三方依赖。原始 JPG 帧序列未逐文件列入清单，可由 tools/playtest.mjs 复现。',
    files: manifestFiles
  };
  await writeFile(path.join(PROJECT_ROOT, 'docs/source-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  check('source manifest written', manifestFiles.length > 20, `${manifestFiles.length} files`);

  const result = {
    checkedAt: new Date().toISOString(),
    project: '退潮档案 / The Ebb File',
    projectVersion: 'v1.0.0',
    tags: { v0_9_0: v090Commit, v1_0_0: v100Commit },
    toolchain: {
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      chrome: 'Chrome 159.0.8154.113 (capture-time environment; see evidence summaries)',
      ffprobe: run('ffprobe', ['-version']).split(/\r?\n/)[0]
    },
    totals: {
      checks: checks.length,
      passed: checks.filter((entry) => entry.ok).length,
      failed
    },
    checks
  };
  await writeFile(path.join(PROJECT_ROOT, 'evidence/verification.json'), JSON.stringify(result, null, 2), 'utf8');
  console.log(`\n${result.totals.passed}/${result.totals.checks} checks passed.`);
  if (failed > 0) process.exitCode = 1;
} catch (error) {
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
}
