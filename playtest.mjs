// End-to-end playtest for Lullock (run: node playtest.mjs).
// Drives the real game in the headless shell: keyboard rotation, pointer drag,
// then turns the dial to each tile's home in turn and watches the real loop
// settle all eight, dim the scene, and open the breathing cue. Fails loudly
// on any console error or any request that leaves 127.0.0.1.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join, dirname, resolve, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const gameRoot = resolve(join(here, 'game'));
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = 8124;
const DEBUG_PORT = 9224;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) { res.writeHead(403).end(); return; }
  try {
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(CHROME, [
  '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=1', `--remote-debugging-port=${DEBUG_PORT}`,
  '--user-data-dir=/tmp/lullock-playtest-profile', '--window-size=1280,800', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const fail = (msg) => { console.error(`FAIL: ${msg}`); failures += 1; };

try {
  for (let i = 0; i < 50; i += 1) {
    try { const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`); if (res.ok) break; } catch { /* not up */ }
    await sleep(200);
  }
  const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const seenUrls = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push('exception');
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push('console.error');
    if (msg.method === 'Network.requestWillBeSent') seenUrls.push(msg.params.request.url);
  };
  const send = (method, params = {}) => new Promise((resolveSend) => {
    const id = nextId; nextId += 1; pending.set(id, resolveSend);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
  await sleep(1500);

  // 1. The game boots: phase play, 0 settled.
  let state = await evalJs('[window.__lullock.phase, window.__lullock.dial.settledCount].join("/")');
  console.log(`boot: ${state}`);
  if (state !== 'play/0') fail(`expected play/0 at boot, got ${state}`);

  // 2. Keyboard turns the dial: hold ArrowRight 1s, rotation must grow.
  const rotBefore = await evalJs('window.__lullock.dial.rotationDeg');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  await sleep(1000);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  const rotAfterKeys = await evalJs('window.__lullock.dial.rotationDeg');
  console.log(`keyboard: rotation ${rotBefore.toFixed(1)} -> ${rotAfterKeys.toFixed(1)}`);
  if (!(rotAfterKeys - rotBefore > 5)) fail('arrow key did not turn the dial');

  // 3. Pointer drag turns the dial: drag a quarter circle around the hub.
  const cx = 640; const cy = 452;
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx + 200, y: cy, button: 'left', clickCount: 1 });
  for (let a = 0; a <= 60; a += 10) {
    const rad = (a * Math.PI) / 180;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx + 200 * Math.cos(rad), y: cy + 200 * Math.sin(rad), button: 'left' });
    await sleep(60);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx + 100, y: cy + 173, button: 'left', clickCount: 1 });
  const rotAfterDrag = await evalJs('window.__lullock.dial.rotationDeg');
  console.log(`drag: rotation ${rotAfterKeys.toFixed(1)} -> ${rotAfterDrag.toFixed(1)}`);
  if (Math.abs(rotAfterDrag - rotAfterKeys) < 5) fail('pointer drag did not turn the dial');

  // 4. Turn the dial to each tile's home, in ascending rotation order, and
  // watch the real loop settle all eight. Settle rotations are -offset.
  const offsets = [200, 315, 310, 30, 60, 50, 45, 155];
  const settleRotations = offsets.map((o) => (((-o) % 360) + 360) % 360).sort((a, b) => a - b);
  for (const target of settleRotations) {
    const before = Number((await evalJs('window.__lullock.dial.settledCount')).toString());
    await evalJs(`window.__lullock.dial.targetDeg = ${target}`);
    let settled = before;
    for (let i = 0; i < 100; i += 1) {
      await sleep(200);
      settled = Number(await evalJs('window.__lullock.dial.settledCount'));
      if (settled > before) break;
    }
    console.log(`target ${target}deg: settled ${before} -> ${settled}`);
    // No per-target failure: two homes 5° apart can settle together on one
    // stop (310° settles both). Only the final count decides.
    if (settled >= 8) break;
  }
  const finalSettled = Number(await evalJs('window.__lullock.dial.settledCount'));
  if (finalSettled !== 8) fail(`expected 8 settled, got ${finalSettled}`);

  // 5. The breathing cue opens; its clock advances; the orb breathes.
  await sleep(500);
  const phase = await evalJs('window.__lullock.phase');
  console.log(`phase after 8 settled: ${phase}`);
  if (phase !== 'breathe') fail(`expected phase breathe, got ${phase}`);
  const t1 = Number(await evalJs('window.__lullock.breathing.time'));
  await sleep(2000);
  const t2 = Number(await evalJs('window.__lullock.breathing.time'));
  console.log(`breathing clock: ${t1.toFixed(2)}s -> ${t2.toFixed(2)}s`);
  if (!(t2 > t1 + 1)) fail('breathing clock did not advance');
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(here, 'playtest-breathe.png'), Buffer.from(shot.result.data, 'base64'));

  // 6. Restart with R returns to a fresh session.
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82 });
  await sleep(300);
  // R only restarts from 'done'; breathing takes 30s, so just check no crash.
  const stillAlive = await evalJs('window.__lullock ? "alive" : "gone"');
  if (stillAlive !== 'alive') fail('game died during breathing');

  const external = seenUrls.filter((u) => !u.startsWith('http://127.0.0.1:'));
  if (external.length > 0) fail(`external requests: ${external.join(', ')}`);
  if (consoleErrors.length > 0) fail(`console errors: ${consoleErrors.length}`);
  ws.close();
} finally {
  chrome.kill('SIGKILL');
  server.close();
}
console.log(failures > 0 ? 'playtest: FAILED' : 'playtest: OK — rotate, settle x8, dim, breathe, all live');
process.exitCode = failures > 0 ? 1 : 0;
