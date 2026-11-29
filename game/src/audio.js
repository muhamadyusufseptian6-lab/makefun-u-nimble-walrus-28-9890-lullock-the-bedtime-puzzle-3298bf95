// Soft sound, synthesized, no files: a low lullaby pad and one gentle chime
// per settled tile. Volume only ever moves slowly — a two-second ramp on every
// change, never a jump — and it quiets as the puzzle settles. Nothing starts
// until the player's first touch or keypress (browser autoplay policy).

// The chimes climb a soft pentatonic ladder as the night deepens.
const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

let audio = null;

function buildAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 750;
  filter.connect(master);
  master.connect(ctx.destination);
  // A low pad: F3 + C4 + F4, barely there, swaying on a slow tremolo.
  const pad = ctx.createGain();
  pad.gain.value = 0.16;
  pad.connect(filter);
  for (const [freq, level] of [[174.61, 0.5], [261.63, 0.32], [349.23, 0.18]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const voice = ctx.createGain();
    voice.gain.value = level;
    osc.connect(voice);
    voice.connect(pad);
    osc.start();
  }
  const tremolo = ctx.createOscillator();
  tremolo.frequency.value = 0.07;
  const tremoloGain = ctx.createGain();
  tremoloGain.gain.value = 0.05;
  tremolo.connect(tremoloGain);
  tremoloGain.connect(pad.gain);
  tremolo.start();
  return { ctx, master, filter };
}

/** Start the pad on the player's first gesture, fading in over three seconds. */
export function startSound() {
  if (!audio) audio = buildAudio();
  if (!audio) return;
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  audio.master.gain.cancelScheduledValues(audio.ctx.currentTime);
  audio.master.gain.linearRampToValueAtTime(0.32, audio.ctx.currentTime + 3);
}

/** Quiet the pad as the puzzle settles: progress 0..1, ramped over two seconds. */
export function setQuiet(progress) {
  if (!audio) return;
  const level = 0.32 * (1 - progress * 0.8);
  audio.master.gain.cancelScheduledValues(audio.ctx.currentTime);
  audio.master.gain.setValueAtTime(audio.master.gain.value, audio.ctx.currentTime);
  audio.master.gain.linearRampToValueAtTime(Math.max(0.02, level), audio.ctx.currentTime + 2);
}

/** One soft chime when a tile settles; higher and quieter as the night deepens. */
export function playChime(settledCount) {
  if (!audio) return;
  const freq = CHIME_NOTES[Math.min(settledCount, CHIME_NOTES.length - 1)];
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const voice = audio.ctx.createGain();
  voice.gain.setValueAtTime(0, now);
  voice.gain.linearRampToValueAtTime(0.22, now + 0.05);
  voice.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
  osc.connect(voice);
  voice.connect(audio.master);
  osc.start(now);
  osc.stop(now + 3);
}
