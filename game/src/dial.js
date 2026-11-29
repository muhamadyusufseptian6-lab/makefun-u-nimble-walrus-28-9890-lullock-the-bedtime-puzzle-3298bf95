// The dial's turning and settling: pure logic, no drawing. One rigid ring, eight
// tiles, each with its own home slot. The player turns the dial slowly (drag or
// arrow keys); a tile settles only when it rests near its home while the dial is
// nearly still, held for half a second. Settled tiles lock to their slots and
// leave the dial behind, so the player turns on to the next one.

import {
  DIAL,
  KEY_SPEED_DEG,
  MAX_DIAL_SPEED_DEG,
  SETTLE_HOLD_SECONDS,
  SETTLE_NEAR_DEG,
  SETTLE_WINDOW_DEG,
  TILE_OFFSETS_DEG,
  angleDistanceDeg,
  wrapDeg,
} from './config.js';
import { PHASES } from './moon-phases.js';

export const TILE_COUNT = PHASES.length;

/** A fresh dial: rotation 0, no tile settled. */
export function createDial() {
  return {
    rotationDeg: 0,
    targetDeg: 0,
    velocityDeg: 0,
    settled: PHASES.map(() => false),
    settleHold: PHASES.map(() => 0),
    settledCount: 0,
  };
}

/** Home slot of tile i, in degrees (0 = east, clockwise). */
export function homeAngleDeg(i) {
  return (i * 360) / TILE_COUNT;
}

/** Where tile i sits right now: locked at home when settled, riding the dial otherwise. */
export function tileAngleDeg(dial, i) {
  if (dial.settled[i]) return homeAngleDeg(i);
  return wrapDeg(homeAngleDeg(i) + TILE_OFFSETS_DEG[i] + dial.rotationDeg);
}

/** How far tile i is from its home slot, in degrees (0..180). */
export function tileDistanceDeg(dial, i) {
  return angleDistanceDeg(tileAngleDeg(dial, i), homeAngleDeg(i));
}

/** True while tile i is close enough to its home for its slot to glow. */
export function tileIsNear(dial, i) {
  return !dial.settled[i] && tileDistanceDeg(dial, i) <= SETTLE_NEAR_DEG;
}

/**
 * Advance the dial one frame. input: { dragDeltaDeg } from a pointer drag, or
 * { keyDir } (-1, 0, 1) while an arrow key is held. The dial chases its target
 * at most MAX_DIAL_SPEED_DEG a second, so it can never whip around.
 * Returns the index of a tile that just settled, or -1.
 */
export function updateDial(dial, input, dt) {
  if (input.dragDeltaDeg) {
    dial.targetDeg += input.dragDeltaDeg;
  } else if (input.keyDir) {
    dial.targetDeg += input.keyDir * KEY_SPEED_DEG * dt;
  }
  const gap = wrapDeg(dial.targetDeg - dial.rotationDeg + 540) - 180;
  const step = Math.max(-MAX_DIAL_SPEED_DEG * dt, Math.min(MAX_DIAL_SPEED_DEG * dt, gap));
  dial.rotationDeg = wrapDeg(dial.rotationDeg + step);
  dial.velocityDeg = dt > 0 ? step / dt : 0;

  // Settling: inside the window, dial nearly still, held half a second.
  const still = Math.abs(dial.velocityDeg) < 4;
  for (let i = 0; i < TILE_COUNT; i += 1) {
    if (dial.settled[i]) continue;
    if (still && tileDistanceDeg(dial, i) <= SETTLE_WINDOW_DEG) {
      dial.settleHold[i] += dt;
      if (dial.settleHold[i] >= SETTLE_HOLD_SECONDS) {
        dial.settled[i] = true;
        dial.settledCount += 1;
        return i;
      }
    } else {
      dial.settleHold[i] = 0;
    }
  }
  return -1;
}

/** The dial's centre, for pointer math. */
export function dialCentre() {
  return { x: DIAL.cx, y: DIAL.cy };
}
