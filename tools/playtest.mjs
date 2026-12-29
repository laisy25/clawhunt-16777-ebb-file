import { spawn } from 'node:child_process';
import { appendFile, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cdp from './cdp.mjs';
import { startStaticServer } from './server.mjs';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const ROUTES = {
  truth: [
    { click: 'start' },
    { choice: 'verify', shot: 'verify' },
    { choice: 'back' },
    { choice: 'open_box' },
    { choice: 'continue', shot: 'after-open' },
    { choice: 'play_tape' },
    { choice: 'back' },
    { choice: 'inspect_photo' },
    { choice: 'back' },
    { choice: 'answer_phone' },
    { choice: 'confront_tape' },
    { choice: 'back' },
    { choice: 'visit_journalist' },
    { choice: 'play_for_her' },
    { choice: 'back' },
    { choice: 'decide' },
    { choice: 'truth' }
  ],
  silence: [
    { click: 'start' },
    { choice: 'verify', shot: 'verify' },
    { choice: 'back' },
    { choice: 'open_box' },
    { choice: 'continue', shot: 'after-open' },
    { choice: 'decide' },
    { choice: 'silence' }
  ],
  refuse: [
    { click: 'start' },
    { choice: 'refuse' },
    { choice: 'refuse_hard' }
  ],
  bug: [
    { click: 'start' },
    { choice: 'verify' },
    { choice: 'back' },
    { choice: 'open_box', keyboard: true }
  ]
};

function parseArgs(argv) {
  const out = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) {
      out[key] = true;
    } else {
      out[key] = next;
      index += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const routeName = String(args.route ?? 'truth');
const route = ROUTES[routeName];
if (!route) throw new Error(`Unknown route: ${routeName}`);
const label = String(args.label ?? `${routeName}`);
const outDir = path.resolve(PROJECT_ROOT, String(args.out ?? path.join('evidence', label)));
const framesDir = path.join(outDir, 'frames');
const timelineFile = path.join(outDir, 'timeline.jsonl');
const summaryFile = path.join(outDir, 'summary.json');
const videoFile = path.join(outDir, 'trajectory.mp4');
const dwellMs = Number.parseInt(String(args.dwell ?? '1600'), 10);
const timeoutSeconds = Number.parseFloat(String(args.timeout ?? '180'));
const doubleGapMs = Number.parseInt(String(args.gap ?? '120'), 10);

await rm(outDir, { recursive: true, force: true });
await mkdir(framesDir, { recursive: true });

const inputs = [];
const frames = [];
const frameWrites = [];
const stateLog = [];
const consoleErrors = [];

let logChain = Promise.resolve();
async function appendTimeline(entry) {
  logChain = logChain.then(() => appendFile(timelineFile, `${JSON.stringify(entry)}\n`, 'utf8'));
  return logChain;
}

async function stateOf(client) {
  return cdp.evaluate(client, 'window.__game.getState()');
}

async function logState(client, reason = 'tick') {
  const state = await stateOf(client);
  const entry = { type: 'state', wallMs: Date.now(), reason, state };
  stateLog.push(entry);
  await appendTimeline(entry);
  return state;
}

function runCommand(command, commandArgs, { allowFailure = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      if (allowFailure) resolve({ code: -1, stdout, stderr: String(error), error });
      else reject(error);
    });
    child.on('close', (code) => {
      if (code === 0 || allowFailure) resolve({ code, stdout, stderr });
      else reject(new Error(`${command} exited ${code}: ${stderr.slice(-1200)}`));
    });
  });
}

function videoTiming() {
  const firstFrame = frames[0];
  if (!firstFrame) return null;
  const epochLike =
    typeof firstFrame.timestamp === 'number' &&
    Math.abs(firstFrame.timestamp * 1000 - Date.now()) < 24 * 60 * 60 * 1000;
  const wallTimes = frames.map((frame) =>
    epochLike && frame.timestamp !== null ? frame.timestamp * 1000 : frame.wallMs
  );
  return {
    source: epochLike ? 'screencast.metadata.timestamp' : 'frame-arrival-wall-clock',
    startEpochMs: Math.round(wallTimes[0]),
    endEpochMs: Math.round(wallTimes[wallTimes.length - 1]),
    wallTimes
  };
}

async function encodeVideo(timing) {
  if (!timing || frames.length === 0) return { encoded: false, reason: 'no frames' };
  const spanSeconds = (timing.endEpochMs - timing.startEpochMs) / 1000;
  const outputFrames = Math.max(1, Math.round(spanSeconds * 30));
  const lines = [];
  let cursor = 0;
  for (let index = 0; index < outputFrames; index += 1) {
    const target = timing.startEpochMs + (index * 1000) / 30;
    while (
      cursor + 1 < timing.wallTimes.length &&
      timing.wallTimes[cursor + 1] <= target + 1
    ) {
      cursor += 1;
    }
    lines.push(`file 'frames/${frames[cursor].file}'`);
  }
  const listFile = path.join(outDir, 'frames.concat.txt');
  await writeFile(listFile, `${lines.join('\n')}\n`, 'utf8');

  const ffmpeg = process.env.FFMPEG_PATH ?? 'ffmpeg';
  const result = await runCommand(
    ffmpeg,
    [
      '-y',
      '-r',
      '30',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listFile,
      '-vf',
      'format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-movflags',
      '+faststart',
      videoFile
    ],
    { allowFailure: true }
  );
  return {
    encoded: result.code === 0,
    outputFrames,
    nominalDurationSeconds: Number((outputFrames / 30).toFixed(3)),
    command: `${ffmpeg} -y -r 30 -f concat -safe 0 -i frames.concat.txt -vf "format=yuv420p" -c:v libx264 -preset veryfast -crf 23 -movflags +faststart trajectory.mp4`,
    stderrTail: result.code === 0 ? undefined : result.stderr.slice(-800)
  };
}

async function clickSelector(client, selector, intent, extra = {}, settleMs = 60) {
  const before = await stateOf(client);
  const box = await cdp.elementCenter(client, selector);
  const wallMs = Date.now();
  await cdp.mouseClick(client, box.x, box.y);
  await cdp.sleep(settleMs);
  const after = await stateOf(client);
  const entry = {
    type: 'input',
    n: inputs.length + 1,
    wallMs,
    action: 'click',
    x: Math.round(box.x),
    y: Math.round(box.y),
    intent,
    ...extra,
    before,
    after
  };
  inputs.push(entry);
  await appendTimeline(entry);
  return { entry, after, box };
}

async function keyboardDoubleChoice(client, choiceId) {
  const before = await stateOf(client);
  const firstWallMs = Date.now();
  await cdp.pressKey(client, '1');
  await cdp.sleep(80);
  const afterFirst = await stateOf(client);
  const firstEntry = {
    type: 'input',
    n: inputs.length + 1,
    wallMs: firstWallMs,
    action: 'key',
    key: '1',
    intent: 'key-repeat-first',
    choice: choiceId,
    before,
    after: afterFirst
  };
  inputs.push(firstEntry);
  await appendTimeline(firstEntry);

  await cdp.sleep(doubleGapMs);
  const secondWallMs = Date.now();
  await cdp.pressKey(client, '1');
  await cdp.sleep(320);
  const afterSecond = await stateOf(client);
  const secondEntry = {
    type: 'input',
    n: inputs.length + 1,
    wallMs: secondWallMs,
    action: 'key',
    key: '1',
    intent: 'key-repeat-second',
    choice: choiceId,
    before: afterFirst,
    after: afterSecond
  };
  inputs.push(secondEntry);
  await appendTimeline(secondEntry);

  return {
    before,
    afterFirst,
    afterSecond,
    firstEntry,
    secondEntry,
    gapMs: secondWallMs - firstWallMs,
    proof: {
      route: 'bug',
      expectedScene: 'open_box',
      afterFirstScene: afterFirst.scene,
      afterSecondScene: afterSecond.scene,
      afterFirstInputs: afterFirst.inputs,
      afterSecondInputs: afterSecond.inputs,
      secondAction: afterSecond.lastAction?.id ?? null,
      secondKeyGapMs: secondWallMs - firstWallMs,
      secondKeyTarget: afterSecond.lastAction?.from ?? null,
      repeatedKeySkippedScene: afterSecond.scene !== 'open_box'
    }
  };
}

const server = await startStaticServer();
const session = await cdp.launchChrome();
const { client } = session;
let logging = false;
let logTimer = null;
let recording = false;
let bugProof = null;

client.on('Runtime.exceptionThrown', (params) => {
  consoleErrors.push(params.exceptionDetails?.text ?? 'Runtime exception');
});
client.on('Log.entryAdded', (params) => {
  if (params.entry?.level === 'error') consoleErrors.push(params.entry.text);
});
client.on('Page.screencastFrame', (params) => {
  if (!recording) {
    client.send('Page.screencastFrameAck', { sessionId: params.sessionId }).catch(() => {});
    return;
  }
  const index = frames.length;
  const file = `frame-${String(index + 1).padStart(6, '0')}.jpg`;
  frames.push({
    index,
    file,
    wallMs: Date.now(),
    timestamp: typeof params.metadata?.timestamp === 'number' ? params.metadata.timestamp : null
  });
  frameWrites.push(writeFile(path.join(framesDir, file), Buffer.from(params.data, 'base64')));
  client.send('Page.screencastFrameAck', { sessionId: params.sessionId }).catch(() => {});
});

let finalState = null;
let abortReason = null;
const screenshots = [];

try {
  await cdp.configureDesktop(client);
  await cdp.navigateAndWait(client, server.url);
  await cdp.sleep(850);
  await cdp.screenshot(client, path.join(outDir, 'menu.png'));
  screenshots.push('menu.png');

  await client.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 80,
    maxWidth: 1280,
    maxHeight: 800,
    everyNthFrame: 2
  });
  recording = true;
  await cdp.sleep(650);

  logTimer = setInterval(async () => {
    if (logging || !recording) return;
    logging = true;
    try {
      await logState(client, 'tick');
    } catch (error) {
      consoleErrors.push(`state log: ${error.message}`);
    } finally {
      logging = false;
    }
  }, 150);

  const deadline = Date.now() + timeoutSeconds * 1000;
  for (const step of route) {
    if (Date.now() > deadline) {
      abortReason = `timeout before step ${JSON.stringify(step)}`;
      break;
    }
    if (step.click === 'start') {
      await clickSelector(client, '#startBtn', 'start', {}, 180);
      await cdp.sleep(Math.max(350, Math.floor(dwellMs * 0.5)));
    } else if (step.choice) {
      const state = await stateOf(client);
      const selected = state.choices?.find((choice) => choice.id === step.choice);
      if (!selected || !selected.available) {
        throw new Error(
          `Choice not available: ${step.choice}; scene=${state.scene}; choices=${JSON.stringify(state.choices)}`
        );
      }
      if (step.keyboard) {
        bugProof = await keyboardDoubleChoice(client, step.choice);
        await cdp.sleep(400);
        finalState = bugProof.afterSecond;
        break;
      }
      await clickSelector(client, `[data-choice="${step.choice}"]`, step.choice, {}, 70);
      await cdp.sleep(dwellMs);
      if (step.shot) {
        const file = `step-${step.shot}.png`;
        await cdp.screenshot(client, path.join(outDir, file));
        screenshots.push(file);
      }
    }
  }

  if (!finalState) {
    finalState = await stateOf(client);
    if (finalState.phase === 'menu') abortReason = abortReason || 'route ended at menu';
  }
  if (routeName !== 'bug' && finalState.phase !== 'ending') {
    abortReason = abortReason || `route ended in ${finalState.phase} at ${finalState.scene}`;
  }
  await cdp.sleep(1100);
  const finalShot = finalState.phase === 'ending' ? `ending-${finalState.ending?.code || 'X'}.png` : 'final.png';
  await cdp.screenshot(client, path.join(outDir, finalShot));
  screenshots.push(finalShot);

  await logState(client, 'final');
  if (logTimer) clearInterval(logTimer);
  logTimer = null;
  await client.send('Page.stopScreencast').catch(() => {});
  recording = false;
  await cdp.sleep(260);
  await Promise.allSettled(frameWrites);

  const timing = videoTiming();
  await writeFile(path.join(outDir, 'frames.json'), JSON.stringify({ timing, frames }, null, 2), 'utf8');
  const encoding = await encodeVideo(timing);

  const summary = {
    label,
    route: routeName,
    requested: { dwellMs, timeoutSeconds, doubleGapMs: routeName === 'bug' ? doubleGapMs : null },
    version: finalState.version,
    finalState,
    bugProof,
    counts: {
      frames: frames.length,
      inputs: inputs.length,
      stateSnapshots: stateLog.length,
      choices: inputs.filter((entry) => entry.intent !== 'start').length
    },
    video: {
      file: encoding.encoded ? 'trajectory.mp4' : null,
      timingSource: timing?.source ?? null,
      startEpochMs: timing?.startEpochMs ?? null,
      endEpochMs: timing?.endEpochMs ?? null,
      durationSeconds: timing ? (timing.endEpochMs - timing.startEpochMs) / 1000 : 0,
      encoding
    },
    alignment: {
      note: 'timeline.jsonl 中 input 的 wallMs 与视频帧元数据使用同一台机器的 wall clock；inputVideoOffsets 给出每个输入相对视频首帧的秒数。',
      inputVideoOffsets: inputs.map((entry) => ({
        n: entry.n,
        intent: entry.intent,
        choice: entry.choice ?? entry.intent,
        videoOffsetSeconds:
          timing && entry.wallMs >= timing.startEpochMs
            ? Number(((entry.wallMs - timing.startEpochMs) / 1000).toFixed(3))
            : 0
      }))
    },
    consoleErrors,
    abortReason,
    artifacts: {
      video: encoding.encoded ? 'trajectory.mp4' : null,
      timeline: 'timeline.jsonl',
      summary: 'summary.json',
      framesDir: 'frames/',
      framesMetadata: 'frames.json',
      screenshots
    }
  };

  await writeFile(summaryFile, JSON.stringify(summary, null, 2), 'utf8');
  console.log(
    JSON.stringify(
      {
        label,
        route: routeName,
        version: finalState.version,
        finalPhase: finalState.phase,
        finalScene: finalState.scene,
        finalEnding: finalState.ending?.code ?? null,
        inputs: inputs.length,
        bugProof,
        video: summary.video,
        consoleErrors
      },
      null,
      2
    )
  );

  if (abortReason || !encoding.encoded || consoleErrors.length > 0) process.exitCode = 1;
} catch (error) {
  if (logTimer) clearInterval(logTimer);
  await cdp.screenshot(client, path.join(outDir, 'error.png')).catch(() => {});
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
} finally {
  await session.close();
  await server.close();
}
