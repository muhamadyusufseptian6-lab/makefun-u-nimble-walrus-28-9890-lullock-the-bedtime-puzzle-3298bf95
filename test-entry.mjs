// TDD-lite checks for the Lullock entry (run: node test-entry.mjs).
// One test per kit requirement: entrypoint exists + stdlib-only, deterministic
// output (two runs, same bytes), dossier formed, no network references in
// game/, index.html under 1 MiB, screenshots within caps, LICENSE MIT,
// owner wallet, README referral footer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const WALLET = '9uZU5o532aL4A384m9w9ThQ7jzrsjDsuhATbtz5P8chQ';
const SLUG = 'u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95';

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

test('entrypoint exists and imports only node stdlib + the vendored library', () => {
  const main = readFileSync(join(here, 'main.ts'), 'utf8');
  assert.match(main, /buildDossier/);
  const imports = [...main.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  for (const spec of imports) {
    assert.ok(spec.startsWith('node:') || spec === './vendor/makefun-game.ts', spec);
  }
});

test('game has no network references', () => {
  for (const file of walk(join(here, 'game'))) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!/https?:\/\//.test(text), `${file} loads over the network`);
    assert.ok(!/src\s*=\s*["']\/\//.test(text), `${file} has a protocol-relative URL`);
  }
  const index = readFileSync(join(here, 'game', 'index.html'), 'utf8');
  assert.ok(index.length < 1024 * 1024, 'index.html over 1 MiB');
  assert.ok(index.includes('src="./src/main.js"'), 'index.html loads main.js');
});

test('screenshots: 3-4 images, each under 256 KiB, long side <= 1280, short side >= 480', async () => {
  const shots = readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  assert.ok(shots.length >= 3 && shots.length <= 4, `got ${shots.length} screenshots`);
  for (const name of shots) {
    const file = join(here, 'screenshots', name);
    const bytes = statSync(file).size;
    assert.ok(bytes <= 262144, `${name} is ${bytes} bytes`);
    const head = readFileSync(file).subarray(0, 8);
    const isPng = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    assert.ok(isPng || isJpeg, `${name} is neither PNG nor JPEG`);
    if (isPng) {
      const buf = readFileSync(file);
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      assert.ok(Math.max(width, height) <= 1280, `${name} long side ${Math.max(width, height)}`);
      assert.ok(Math.min(width, height) >= 480, `${name} short side ${Math.min(width, height)}`);
    }
  }
});

test('owner file holds only the public wallet', () => {
  const owner = JSON.parse(readFileSync(join(here, 'owner.json'), 'utf8'));
  assert.deepEqual(owner, { wallet: WALLET });
});

test('README carries the referral footer; LICENSE is MIT', () => {
  assert.ok(readFileSync(join(here, 'README.md'), 'utf8').includes('515temp1'));
  assert.match(readFileSync(join(here, 'LICENSE'), 'utf8'), /MIT License/);
});

test('main.ts output is deterministic: two runs, same dossier bytes', () => {
  const outA = mkdtempSync(join(tmpdir(), 'lullock-a-'));
  const outB = mkdtempSync(join(tmpdir(), 'lullock-b-'));
  try {
    for (const out of [outA, outB]) {
      execFileSync(process.execPath, ['main.ts'], {
        cwd: here,
        env: { ...process.env, MAKEFUN_OUTPUT_DIR: out },
        stdio: 'pipe',
      });
    }
    const a = readFileSync(join(outA, 'dossier.json'));
    const b = readFileSync(join(outB, 'dossier.json'));
    assert.ok(a.equals(b), 'dossier.json differs between runs');
    assert.ok(existsSync(join(outA, 'game', 'index.html')));
    assert.ok(existsSync(join(outA, 'screenshots', '1-start.png')));
  } finally {
    rmSync(outA, { recursive: true, force: true });
    rmSync(outB, { recursive: true, force: true });
  }
});
