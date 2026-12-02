// sound.js — tiny WebAudio beeps, no audio files. A single oscillator with
// a short envelope per action; created lazily on the first user gesture so
// the browser autoplay rules are respected. Screenshot scenes stay silent.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function beep(freq, dur, type, vol, when = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSound(name) {
  try {
    if (name === 'plant') beep(320, 0.12, 'triangle', 0.15);
    else if (name === 'water') { beep(520, 0.1, 'sine', 0.12); beep(390, 0.14, 'sine', 0.1, 0.07); }
    else if (name === 'harvest') { beep(660, 0.1, 'triangle', 0.14); beep(880, 0.16, 'triangle', 0.14, 0.09); }
    else if (name === 'coin') { beep(990, 0.08, 'square', 0.08); beep(1320, 0.14, 'square', 0.08, 0.07); }
    else if (name === 'day') beep(440, 0.2, 'sine', 0.1);
    else if (name === 'error') beep(160, 0.15, 'sawtooth', 0.08);
  } catch {
    // Audio is decoration only; never let it break the game.
  }
}
