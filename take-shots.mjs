// Take Lullock's screenshots with the headless shell (no Playwright package):
// serve game/ on 127.0.0.1, drive chrome-headless-shell over CDP, navigate to
// each ?shot= URL from shots.json, and capture a PNG. Every request the page
// makes is logged, and every console error is collected — the run fails loudly
// if the page reaches for the network or throws.
//
// Run: node take-shots.mjs   (from this directory)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, dirname, resolve, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const gameRoot = resolve(join(here, 'game'));
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = 8123;
const DEBUG_PORT = 9223;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const requests = [];
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  requests.push(url.pathname);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((resolveListen) => server.listen(PORT, '127.0.0.1', resolveListen));

const chrome = spawn(CHROME, [
  '--headless',
  '--no-sandbox',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  `--remote-debugging-port=${DEBUG_PORT}`,
  '--user-data-dir=/tmp/lullock-chrome-profile',
  '--window-size=1280,800',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDebugger() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('chrome headless shell did not open its debugger port');
}

let failures = 0;
try {
  await waitForDebugger();
  const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target in the headless shell');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    ws.onopen = resolveOpen;
    ws.onerror = rejectOpen;
  });

  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const failedRequests = [];
  const seenUrls = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails?.exception?.description ?? 'exception');
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (msg.method === 'Network.requestWillBeSent') seenUrls.push(msg.params.request.url);
    if (msg.method === 'Network.loadingFailed') failedRequests.push(msg.params.errorText);
  };
  const send = (method, params = {}) => new Promise((resolveSend) => {
    const id = nextId;
    nextId += 1;
    pending.set(id, resolveSend);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  for (const shot of shots) {
    const url = `http://127.0.0.1:${PORT}/index.html${shot.query}`;
    await send('Page.navigate', { url });
    await sleep(1800);
    const state = await send('Runtime.evaluate', {
      expression: 'window.__lullock ? [window.__lullock.phase, window.__lullock.dial.settledCount, window.__lullock.dial.rotationDeg].join("/") : "no-game"',
      returnByValue: true,
    });
    const shotResult = await send('Page.captureScreenshot', { format: 'png' });
    const data = shotResult.result?.data;
    if (!data) throw new Error(`no screenshot data for ${shot.name}`);
    const out = join(here, 'screenshots', shot.name);
    writeFileSync(out, Buffer.from(data, 'base64'));
    const bytes = statSync(out).size;
    console.log(`${shot.name}: state=${state.result?.result?.value} bytes=${bytes}`);
    if (bytes > 262144) {
      console.error(`  OVER 256 KiB — needs JPEG conversion`);
      failures += 1;
    }
  }

  console.log(`requests served: ${[...new Set(requests)].join(', ')}`);
  const external = seenUrls.filter((u) => !u.startsWith('http://127.0.0.1:'));
  if (external.length > 0) {
    console.error(`EXTERNAL REQUESTS: ${external.join(', ')}`);
    failures += 1;
  }
  if (failedRequests.length > 0) {
    console.error(`FAILED REQUESTS: ${failedRequests.join(', ')}`);
    failures += 1;
  }
  if (consoleErrors.length > 0) {
    console.error(`CONSOLE ERRORS: ${consoleErrors.join(' | ')}`);
    failures += 1;
  }
  ws.close();
} finally {
  chrome.kill('SIGKILL');
  server.close();
}
process.exitCode = failures > 0 ? 1 : 0;
console.log(failures > 0 ? 'take-shots: FAILED' : 'take-shots: OK');
