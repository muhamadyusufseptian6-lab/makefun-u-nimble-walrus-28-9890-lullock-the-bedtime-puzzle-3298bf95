// The closing breathing cue: a soft glowing circle that grows for four seconds
// ("Tarik napas…") and shrinks for six ("Hembuskan…"), three slow breaths,
// then a quiet goodnight. Pure timing, no drawing.

import { BREATH_COUNT, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';

export function createBreathing() {
  return {
    active: false,
    time: 0,
    breathsDone: 0,
    finished: false,
  };
}

/** Begin the cue after the last tile settles. */
export function startBreathing(breathing) {
  breathing.active = true;
  breathing.time = 0;
  breathing.breathsDone = 0;
  breathing.finished = false;
}

/** Advance the cue; returns the circle's size 0..1 and the line to show. */
export function updateBreathing(breathing, dt) {
  if (!breathing.active) return { size: 0, line: '', finished: false };
  breathing.time += dt;
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const inCycle = breathing.time % cycle;
  const breathIndex = Math.floor(breathing.time / cycle);
  if (breathIndex >= BREATH_COUNT) {
    breathing.finished = true;
    return { size: 0.45, line: 'Selamat tidur.', finished: true };
  }
  breathing.breathsDone = breathIndex;
  if (inCycle < BREATH_IN_SECONDS) {
    const t = inCycle / BREATH_IN_SECONDS;
    const eased = 1 - Math.pow(1 - t, 2);
    return { size: 0.35 + 0.65 * eased, line: 'Tarik napas…', finished: false };
  }
  const t = (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  const eased = 1 - Math.pow(1 - t, 2);
  return { size: 1 - 0.65 * eased, line: 'Hembuskan…', finished: false };
}
