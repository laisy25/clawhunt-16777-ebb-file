import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

export function findChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('Chrome/Chromium not found. Set CHROME_PATH to a local executable.');
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForFile(file, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const text = await readFile(file, 'utf8');
      if (text.trim()) return text;
    } catch {
      /* keep waiting */
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${file}`);
}

export async function launchChrome({ width = 1280, height = 800 } = {}) {
  const executable = findChrome();
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), 'ebb-file-chrome-'));
  const child = spawn(
    executable,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--mute-audio',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--force-color-profile=srgb',
      `--window-size=${width},${height}`,
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank'
    ],
    { stdio: 'ignore', windowsHide: true }
  );

  const activePortFile = path.join(userDataDir, 'DevToolsActivePort');
  const activePort = await waitForFile(activePortFile);
  const port = Number(activePort.split(/\r?\n/)[0]);
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const target = await (
    await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
  ).json();

  const client = await connectCdp(target.webSocketDebuggerUrl);

  async function close() {
    try {
      await client.send('Browser.close');
    } catch {
      /* browser may already be shutting down */
    }
    await sleep(250);
    try {
      if (process.platform === 'win32') {
        await new Promise((resolve) => {
          const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
            stdio: 'ignore',
            windowsHide: true
          });
          killer.on('exit', resolve);
          killer.on('error', resolve);
        });
      } else {
        child.kill('SIGTERM');
      }
    } catch {
      /* best effort */
    }
    try {
      await rm(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 });
    } catch {
      /* Chrome can hold a lock briefly; the temp profile is disposable. */
    }
    client.close();
  }

  return { executable, port, version, target, client, close };
}

async function connectCdp(webSocketUrl) {
  const ws = new WebSocket(webSocketUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('CDP websocket open timeout')), 10000);
    ws.addEventListener(
      'open',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
    ws.addEventListener(
      'error',
      (event) => {
        clearTimeout(timer);
        reject(new Error(`CDP websocket error: ${event.message ?? 'unknown'}`));
      },
      { once: true }
    );
  });

  let nextId = 1;
  const pending = new Map();
  const handlers = new Map();

  ws.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }

    if (Object.prototype.hasOwnProperty.call(message, 'id')) {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${message.error.message} (${message.error.code})`));
      else entry.resolve(message.result);
      return;
    }

    const listeners = handlers.get(message.method);
    if (!listeners) return;
    for (const listener of listeners) {
      try {
        listener(message.params ?? {});
      } catch (error) {
        console.error(`CDP handler failed for ${message.method}:`, error);
      }
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 15000);
      pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        }
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function on(method, listener) {
    if (!handlers.has(method)) handlers.set(method, new Set());
    handlers.get(method).add(listener);
    return () => handlers.get(method)?.delete(listener);
  }

  function close() {
    try {
      ws.close();
    } catch {
      /* ignore */
    }
  }

  return { send, on, close, ws };
}

export async function configureDesktop(client, { width = 1280, height = 800 } = {}) {
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Log.enable');
  await client.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
    screenWidth: width,
    screenHeight: height
  });
}

export async function navigateAndWait(client, url, timeoutMs = 15000) {
  await client.send('Page.navigate', { url });
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const result = await client.send('Runtime.evaluate', {
      expression: 'window.__ready === true && document.readyState === "complete"',
      returnByValue: true
    });
    if (result.result?.value === true) return;
    await sleep(100);
  }
  throw new Error(`Page did not become ready: ${url}`);
}

export async function evaluate(client, expression) {
  const result = await client.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || 'Runtime.evaluate failed');
  }
  return result.result?.value;
}

export async function pressKey(client, key) {
  const code = /^[0-9]$/.test(key) ? `Digit${key}` : key;
  const virtualKey = /^[0-9]$/.test(key) ? key.charCodeAt(0) : 0;
  await client.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    text: key,
    windowsVirtualKeyCode: virtualKey,
    nativeVirtualKeyCode: virtualKey
  });
  await client.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
    windowsVirtualKeyCode: virtualKey,
    nativeVirtualKeyCode: virtualKey
  });
}

export async function mouseClick(client, x, y) {
  await client.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await client.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x,
    y,
    button: 'left',
    clickCount: 1
  });
  await client.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x,
    y,
    button: 'left',
    clickCount: 1
  });
}

export async function elementCenter(client, selector) {
  await evaluate(
    client,
    `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    })()`
  );
  await sleep(90);
  const box = await evaluate(
    client,
    `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
    })()`
  );
  if (!box) throw new Error(`Element not found: ${selector}`);
  return box;
}

export async function screenshot(client, file) {
  const result = await client.send('Page.captureScreenshot', { format: 'png' });
  await writeFile(file, Buffer.from(result.data, 'base64'));
}
