// The night garden behind the dial: sky, stars, the setting moon, low hills,
// sleeping flowers and fireflies. Everything is procedural and seeded (one
// mulberry32 stream in config.js), so the same garden grows on every load.
// As the session dims, the moon sinks, the stars brighten and the fireflies
// wake — the garden itself falls asleep with the player.

import { FIELD, SEED, THEME, mulberry32 } from './config.js';

const rng = mulberry32(SEED);
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({
    x: 30 + rng() * (FIELD.width - 60),
    y: 20 + rng() * 430,
    r: 0.6 + rng() * 1.5,
    twinkle: rng() * Math.PI * 2,
  });
}
const FLOWERS = [];
for (let i = 0; i < 26; i += 1) {
  FLOWERS.push({
    x: 20 + rng() * (FIELD.width - 40),
    y: 640 + rng() * 130,
    r: 2 + rng() * 3.5,
    hue: rng(),
  });
}
const FIREFLIES = [];
for (let i = 0; i < 14; i += 1) {
  FIREFLIES.push({
    x: 60 + rng() * (FIELD.width - 120),
    y: 480 + rng() * 260,
    drift: rng() * Math.PI * 2,
    speed: 6 + rng() * 10,
    glow: rng() * Math.PI * 2,
  });
}

/** The moon sinks and shrinks as tiles settle: progress 0..1. */
export function moonPosition(progress) {
  return {
    x: 1020 - progress * 60,
    y: 132 + progress * 190,
    r: 52 - progress * 12,
  };
}

/**
 * Draw the garden. time is seconds (frozen for screenshots); progress is
 * settled tiles / 8, 0..1.
 */
export function drawGarden(ctx, time, progress) {
  // Sky: deep indigo, deepening as the session dims.
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#161e3d');
  sky.addColorStop(0.55, THEME.deep);
  sky.addColorStop(1, THEME.deeper);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars: they brighten as the scene dims, so the dark stays readable.
  for (const star of STARS) {
    const alpha = (0.35 + progress * 0.55) * (0.75 + 0.25 * Math.sin(time * 0.6 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = THEME.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, sinking as the puzzle settles.
  const moon = moonPosition(progress);
  const glow = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.4, moon.x, moon.y, moon.r * 3.2);
  glow.addColorStop(0, 'rgba(230, 212, 154, 0.20)');
  glow.addColorStop(1, 'rgba(230, 212, 154, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moon.x - moon.r * 3.2, moon.y - moon.r * 3.2, moon.r * 6.4, moon.r * 6.4);
  ctx.fillStyle = THEME.accent;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.fill();
  // Two quiet craters, so the moon is a place, not a flat disc.
  ctx.fillStyle = 'rgba(16, 23, 46, 0.16)';
  ctx.beginPath();
  ctx.arc(moon.x - moon.r * 0.3, moon.y - moon.r * 0.2, moon.r * 0.16, 0, Math.PI * 2);
  ctx.arc(moon.x + moon.r * 0.25, moon.y + moon.r * 0.3, moon.r * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Low hills, two layers, darker as they fall away.
  ctx.fillStyle = '#1a2447';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.bezierCurveTo(260, 590, 520, 660, 820, 620);
  ctx.bezierCurveTo(1020, 596, 1160, 640, 1280, 612);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#141c38';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.bezierCurveTo(300, 660, 620, 720, 900, 686);
  ctx.bezierCurveTo(1080, 668, 1200, 700, 1280, 684);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();

  // Sleeping flowers: small, dim, closed for the night.
  for (const flower of FLOWERS) {
    ctx.globalAlpha = 0.5 - progress * 0.2;
    ctx.fillStyle = flower.hue < 0.5 ? THEME.soft : THEME.leaf;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, flower.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fireflies wake as it gets dark: slow drifts, soft pulses.
  for (const fly of FIREFLIES) {
    const fx = fly.x + Math.sin(time * 0.12 + fly.drift) * fly.speed * 2;
    const fy = fly.y + Math.cos(time * 0.09 + fly.drift) * fly.speed;
    const alpha = progress * (0.35 + 0.3 * Math.sin(time * 0.9 + fly.glow));
    if (alpha <= 0.02) continue;
    const halo = ctx.createRadialGradient(fx, fy, 0, fx, fy, 12);
    halo.addColorStop(0, `rgba(230, 212, 154, ${alpha})`);
    halo.addColorStop(1, 'rgba(230, 212, 154, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(fx - 12, fy - 12, 24, 24);
  }
}
