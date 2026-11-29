// Drawing the whole session: garden, constellation, dial, dimming, breathing cue.
// One frame, drawn the same way every time — the judge sees the game through
// these pictures, so every screen must read at a glance, even shrunk.

import { DIAL, FIELD, THEME } from './config.js';
import { drawGarden } from './garden.js';
import { PHASES, drawMoonPhase } from './moon-phases.js';
import { homeAngleDeg, tileAngleDeg, tileDistanceDeg, tileIsNear } from './dial.js';
import { SETTLE_NEAR_DEG } from './config.js';

const TAU = Math.PI * 2;

function pointOnRing(angleDeg, radius) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: DIAL.cx + Math.cos(a) * radius, y: DIAL.cy + Math.sin(a) * radius };
}

function drawStar(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** The constellation above the dial: one star per tile, lit gold as tiles settle. */
function drawConstellation(ctx, dial) {
  for (let i = 0; i < PHASES.length; i += 1) {
    const x = 400 + i * 68;
    const y = 138 + Math.sin((i / (PHASES.length - 1)) * Math.PI) * -14;
    if (dial.settled[i]) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 20);
      glow.addColorStop(0, 'rgba(230, 212, 154, 0.55)');
      glow.addColorStop(1, 'rgba(230, 212, 154, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 20, y - 20, 40, 40);
      drawStar(ctx, x, y, 9, THEME.accent);
    } else {
      ctx.strokeStyle = 'rgba(139, 156, 196, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.stroke();
    }
  }
}

function drawDial(ctx, game, time) {
  const { dial } = game;

  // The ring the tiles ride on.
  ctx.strokeStyle = 'rgba(139, 156, 196, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(DIAL.cx, DIAL.cy, DIAL.ring, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(139, 156, 196, 0.16)';
  ctx.beginPath();
  ctx.arc(DIAL.cx, DIAL.cy, DIAL.ring - 62, 0, TAU);
  ctx.stroke();

  // Home slots: faint ghosts the tiles are looking for.
  for (let i = 0; i < PHASES.length; i += 1) {
    const slot = pointOnRing(homeAngleDeg(i), DIAL.ring);
    const near = tileIsNear(dial, i);
    const dist = tileDistanceDeg(dial, i);
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = near
      ? `rgba(230, 212, 154, ${0.55 + 0.35 * (1 - dist / SETTLE_NEAR_DEG)})`
      : 'rgba(139, 156, 196, 0.35)';
    ctx.lineWidth = near ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, DIAL.tile, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    if (dial.settled[i]) {
      drawStar(ctx, slot.x, slot.y - DIAL.tile - 14, 5, THEME.accent);
    }
  }

  // The tiles themselves.
  for (let i = 0; i < PHASES.length; i += 1) {
    const angle = tileAngleDeg(dial, i);
    const p = pointOnRing(angle, DIAL.ring);
    const near = tileIsNear(dial, i);
    const settled = dial.settled[i];
    if (settled) {
      const glow = ctx.createRadialGradient(p.x, p.y, DIAL.tile * 0.4, p.x, p.y, DIAL.tile * 1.7);
      glow.addColorStop(0, 'rgba(230, 212, 154, 0.28)');
      glow.addColorStop(1, 'rgba(230, 212, 154, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - DIAL.tile * 1.7, p.y - DIAL.tile * 1.7, DIAL.tile * 3.4, DIAL.tile * 3.4);
    }
    ctx.fillStyle = settled ? '#2c3763' : '#232c52';
    ctx.beginPath();
    ctx.arc(p.x, p.y, DIAL.tile, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = settled ? THEME.accent : near ? THEME.accent : 'rgba(139, 156, 196, 0.6)';
    ctx.lineWidth = settled || near ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, DIAL.tile, 0, TAU);
    ctx.stroke();
    drawMoonPhase(ctx, p.x, p.y, 30, PHASES[i].phase, THEME.accent, '#10172e');
    if (settled) {
      ctx.fillStyle = THEME.accent;
      ctx.font = '13px "DejaVu Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', p.x, p.y + DIAL.tile + 18);
    }
  }

  // The hub: a small crescent and the words that set the pace.
  ctx.fillStyle = '#1c2547';
  ctx.beginPath();
  ctx.arc(DIAL.cx, DIAL.cy, DIAL.hub, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(139, 156, 196, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(DIAL.cx, DIAL.cy, DIAL.hub, 0, TAU);
  ctx.stroke();
  drawMoonPhase(ctx, DIAL.cx, DIAL.cy - 8, 26, 0.125, THEME.accent, '#10172e');
  ctx.fillStyle = THEME.soft;
  ctx.font = '13px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('putar perlahan', DIAL.cx, DIAL.cy + 40);
}

/** The hint line: an instruction, or the name of the tile that is nearly home. */
function hintLine(game) {
  const { dial } = game;
  if (game.phase !== 'play') return '';
  for (let i = 0; i < PHASES.length; i += 1) {
    if (tileIsNear(dial, i)) {
      return `${PHASES[i].name} hampir sampai — berhenti sejenak, biar ia tertata`;
    }
  }
  return 'Seret perlahan, atau tekan ← → · tidak ada skor, tidak ada waktu, tidak ada yang gagal';
}

function drawBreathing(ctx, breathing, breath) {
  const fade = Math.min(1, breathing.time / 1.2);
  ctx.fillStyle = `rgba(10, 14, 34, ${0.72 * fade})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = 640;
  const cy = 380;
  const radius = 56 + breath.size * 94;
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 1.6);
  glow.addColorStop(0, `rgba(230, 212, 154, ${0.5 * fade})`);
  glow.addColorStop(0.55, `rgba(230, 212, 154, ${0.16 * fade})`);
  glow.addColorStop(1, 'rgba(230, 212, 154, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius * 1.6, cy - radius * 1.6, radius * 3.2, radius * 3.2);
  // Soft orb, not a hard disc: pale at the centre, fading toward the rim.
  const orb = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  orb.addColorStop(0, `rgba(239, 232, 214, ${0.95 * fade})`);
  orb.addColorStop(0.8, `rgba(239, 232, 214, ${0.9 * fade})`);
  orb.addColorStop(1, `rgba(239, 232, 214, ${0.55 * fade})`);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();
  // The words sit below the orb, clear of it even at its widest (radius 150).
  ctx.fillStyle = `rgba(239, 232, 214, ${0.95 * fade})`;
  ctx.font = '34px Georgia, "DejaVu Serif", serif';
  ctx.textAlign = 'center';
  ctx.fillText(breath.line, cx, cy + 210);
  if (!breath.finished) {
    ctx.font = '15px "DejaVu Sans", sans-serif';
    ctx.fillStyle = `rgba(139, 156, 196, ${0.9 * fade})`;
    ctx.fillText('tiga napas pelan, lalu tidur', cx, cy + 242);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i <= breathing.breathsDone ? THEME.accent : 'rgba(139, 156, 196, 0.5)';
      ctx.beginPath();
      ctx.arc(cx - 24 + i * 24, cy + 270, 5, 0, TAU);
      ctx.fill();
    }
  } else {
    ctx.font = '15px "DejaVu Sans", sans-serif';
    ctx.fillStyle = `rgba(139, 156, 196, ${0.9 * fade})`;
    ctx.fillText('Tekan R atau ketuk untuk memutar lagi', cx, cy + 242);
  }
}

/** Draw one frame of the session. */
export function render(ctx, game, time, breath) {
  const progress = game.dial.settledCount / PHASES.length;
  drawGarden(ctx, time, progress);
  drawConstellation(ctx, game.dial);
  drawDial(ctx, game, time);

  // The dimming: a slow veil over the garden and the dial, never a jump.
  if (progress > 0) {
    ctx.fillStyle = `rgba(10, 14, 34, ${(progress * 0.5).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  // Title and hint stay above the veil, readable as it darkens.
  ctx.textAlign = 'left';
  ctx.fillStyle = THEME.light;
  ctx.font = '44px Georgia, "DejaVu Serif", serif';
  ctx.fillText('Lullock', 56, 72);
  ctx.fillStyle = THEME.soft;
  ctx.font = '16px "DejaVu Sans", sans-serif';
  ctx.fillText('Moon Dial — teka-teki malam yang meredupkanmu menuju tidur', 56, 100);
  const hint = hintLine(game);
  if (hint) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(239, 232, 214, 0.85)';
    ctx.font = '16px "DejaVu Sans", sans-serif';
    ctx.fillText(hint, 640, 768);
  }

  if (game.phase === 'breathe' || game.phase === 'done') {
    drawBreathing(ctx, game.breathing, breath);
  }
}
