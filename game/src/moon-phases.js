// The eight moon-phase tiles of the Moon Dial. One tile, one phase of the moon:
// new, young crescent, first quarter, waxing gibbous, full, waning gibbous,
// last quarter, old crescent. The phase is drawn with two arcs — the lit limb
// and the curved terminator — so each tile reads as a real moon at a glance.

export const PHASES = [
  { phase: 0.0, name: 'Bulan baru' },
  { phase: 0.125, name: 'Sabit muda' },
  { phase: 0.25, name: 'Perempat awal' },
  { phase: 0.375, name: 'Cembung awal' },
  { phase: 0.5, name: 'Purnama' },
  { phase: 0.625, name: 'Cembung akhir' },
  { phase: 0.75, name: 'Perempat akhir' },
  { phase: 0.875, name: 'Sabit tua' },
];

/**
 * Draw one moon phase inside a disc at (x, y) of radius r.
 * phase: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
 * lit: the pale moonlight colour; dark: the unlit face.
 */
export function drawMoonPhase(ctx, x, y, r, phase, lit, dark) {
  const waxing = phase < 0.5;
  // The terminator's horizontal reach: 0 at the quarters, r at new/full.
  const rx = Math.max(0.001, r * Math.abs(Math.cos(2 * Math.PI * phase)));
  const crescent = phase < 0.25 || phase > 0.75;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  // Unlit face first.
  ctx.fillStyle = dark;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);

  // Lit region: the limb on the lit side, closed by the terminator ellipse.
  ctx.fillStyle = lit;
  ctx.beginPath();
  if (waxing) {
    // Limb: right half, top to bottom through the east.
    ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
    // Terminator back to the top: through the west for a crescent, the east
    // for a gibbous (canvas angles grow clockwise, y pointing down).
    ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, !crescent);
  } else {
    // Limb: left half, top to bottom through the west.
    ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, true);
    // Terminator back to the top: through the east for a crescent, the west
    // for a gibbous.
    ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, crescent);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
