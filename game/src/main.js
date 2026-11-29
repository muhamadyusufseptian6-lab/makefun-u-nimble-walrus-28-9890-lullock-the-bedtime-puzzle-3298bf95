// Lullock — Moon Dial: the session loop. One slow rotating puzzle: drag the
// dial (or hold the arrow keys), let each moon-phase tile settle into its home
// slot, and the garden dims and quiets tile by tile until the breathing cue
// closes the night. No score, no timer, no fail state, no fast action.
//
// ?shot=start|turn|dim|breathe stages a frozen moment of a real session for
// screenshots: the same rules, the same dimming, the animation clock held still.

import { FIELD } from './config.js';
import { TILE_COUNT, createDial, dialCentre, updateDial } from './dial.js';
import { createBreathing, startBreathing, updateBreathing } from './breathing.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { playChime, setQuiet, startSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function createGame() {
  return {
    phase: 'play',
    dial: createDial(),
    breathing: createBreathing(),
    time: 0,
    frozenTime: null,
    keyDir: 0,
    dragging: false,
    lastPointerAngle: 0,
  };
}

const game = createGame();
window.__lullock = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) game.frozenTime = stageShot(shot, game);

function resetGame() {
  const fresh = createGame();
  game.phase = fresh.phase;
  game.dial = fresh.dial;
  game.breathing = fresh.breathing;
  game.time = 0;
  setQuiet(0);
}

function progress() {
  return game.dial.settledCount / TILE_COUNT;
}

function pointerAngle(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
  const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
  const centre = dialCentre();
  return (Math.atan2(y - centre.y, x - centre.x) * 180) / Math.PI;
}

function angleDelta(from, to) {
  let d = to - from;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

canvas.addEventListener('pointerdown', (event) => {
  startSound();
  if (game.phase === 'done') {
    resetGame();
    return;
  }
  game.dragging = true;
  game.lastPointerAngle = pointerAngle(event);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!game.dragging) return;
  const angle = pointerAngle(event);
  game.dragDeltaDeg = (game.dragDeltaDeg ?? 0) + angleDelta(game.lastPointerAngle, angle);
  game.lastPointerAngle = angle;
});

function endDrag() {
  game.dragging = false;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (event) => {
  startSound();
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
    game.keyDir = -1;
    event.preventDefault();
  } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
    game.keyDir = 1;
    event.preventDefault();
  } else if ((event.key === 'r' || event.key === 'R') && game.phase === 'done') {
    resetGame();
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
    if (game.keyDir === -1) game.keyDir = 0;
  } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
    if (game.keyDir === 1) game.keyDir = 0;
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  let breath = { size: 0, line: '', finished: false };
  if (game.frozenTime !== null) {
    // Screenshot staging: the clock is held still, the frame is deterministic.
    if (game.phase === 'breathe') breath = updateBreathing(game.breathing, 0);
    render(ctx, game, game.frozenTime, breath);
  } else {
    game.time += dt;
    if (game.phase === 'play') {
      const settled = updateDial(
        game.dial,
        { dragDeltaDeg: game.dragDeltaDeg ?? 0, keyDir: game.keyDir },
        dt,
      );
      game.dragDeltaDeg = 0;
      if (settled >= 0) {
        playChime(game.dial.settledCount - 1);
        setQuiet(progress());
        if (game.dial.settledCount === TILE_COUNT) {
          game.phase = 'breathe';
          startBreathing(game.breathing);
        }
      }
    } else if (game.phase === 'breathe') {
      breath = updateBreathing(game.breathing, dt);
      if (breath.finished) game.phase = 'done';
    }
    render(ctx, game, game.time, breath);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
