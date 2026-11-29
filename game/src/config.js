// Lullock — Moon Dial: one theme, one tuning table, named once and used everywhere.
//
// Theme "Moonlit Garden" (custom theme, theme-factory): a deep indigo night, dusty
// blue, moonlight gold, warm starlight. The palette stays low-contrast on purpose:
// the scene must stay readable as it darkens, and nothing may flash or startle.
export const THEME = {
  name: 'Moonlit Garden',
  deep: '#10172e',
  deeper: '#0a0e22',
  primary: '#5f7099',
  soft: '#8b9cc4',
  accent: '#e6d49a',
  light: '#efe8d6',
  star: '#f5efdd',
  leaf: '#3d5a4a',
};

// Logical canvas size. The page scales it to fit; screenshots are taken at 1280x800.
export const FIELD = { width: 1280, height: 800 };

// The dial: one slow rotating ring the player turns. Eight moon-phase tiles ride
// on it; each has a home slot on the ring, reached by turning the dial.
export const DIAL = {
  cx: 640,
  cy: 452,
  ring: 252,
  tile: 48,
  hub: 64,
};

// How far each tile starts from its home slot, in degrees. Fixed, distinct, and
// never zero: finding each tile's home is the puzzle. The dial turns slowly, so
// the player settles one tile, then turns on to the next.
export const TILE_OFFSETS_DEG = [200, 315, 310, 30, 60, 50, 45, 155];

// A tile settles when it rests inside this window of its home slot while the dial
// is nearly still, held for SETTLE_HOLD_SECONDS. Nearer than SETTLE_NEAR_DEG the
// slot glows softly, so the player feels "getting warmer" without any hurry.
export const SETTLE_WINDOW_DEG = 7;
export const SETTLE_NEAR_DEG = 25;
export const SETTLE_HOLD_SECONDS = 0.5;

// The dial can never whip around: 30 degrees a second at most, 16 from the keys.
export const MAX_DIAL_SPEED_DEG = 30;
export const KEY_SPEED_DEG = 16;

// The closing breathing cue: 4 seconds in, 6 seconds out, three slow breaths.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

// One seed for every procedural mark (stars, fireflies, flowers). Same seed,
// same garden, every load — the screenshots are deterministic.
export const SEED = 20261129;

/** Small seeded generator (mulberry32): deterministic, stdlib-free, no Math.random. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smallest absolute angle between two headings, in degrees (0..180). */
export function angleDistanceDeg(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Math.abs(d);
}

/** Wrap any angle into 0..360. */
export function wrapDeg(a) {
  const r = a % 360;
  return r < 0 ? r + 360 : r;
}
