// The screenshot scenes behind ?shot=start|turn|dim|breathe. Each one stages the
// real game state at a moment of a real session — tiles settled by the same
// rules, the same dimming, the same breathing cue — with the animation clock
// frozen, so the same URL always renders the same frame.

import { startBreathing } from './breathing.js';

/** Frozen animation time per shot, in seconds (fireflies and star twinkle rest). */
const SHOT_TIME = { start: 8, turn: 14, dim: 22, breathe: 2 };

/**
 * Stage the game for the named shot and return the frozen time to render with.
 * Unknown names stage the start.
 */
export function stageShot(name, game) {
  const dial = game.dial;
  if (name === 'turn') {
    for (const i of [0, 2, 5]) dial.settled[i] = true;
    dial.settledCount = 3;
    // 160° parks every loose tile clear of the settled ones (nearest gap 25°).
    dial.rotationDeg = 160;
  } else if (name === 'dim') {
    for (let i = 0; i < 8; i += 1) {
      if (i !== 6) dial.settled[i] = true;
    }
    dial.settledCount = 7;
    // 300° parks the one loose tile at 255°, 30° clear of its neighbours.
    dial.rotationDeg = 300;
  } else if (name === 'breathe') {
    for (let i = 0; i < 8; i += 1) dial.settled[i] = true;
    dial.settledCount = 8;
    dial.rotationDeg = 0;
    game.phase = 'breathe';
    startBreathing(game.breathing);
    game.breathing.time = 2;
  }
  return SHOT_TIME[name] ?? SHOT_TIME.start;
}
