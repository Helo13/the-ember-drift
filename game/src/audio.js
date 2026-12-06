// audio.js — small procedural WebAudio sounds for The Ember Drift.
// No audio files: every sound is a few oscillators, started only after
// the first user gesture (browsers require it). M toggles mute.

let actx = null;
let muted = false;
let drone = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (drone) drone.gain.value = muted ? 0 : 0.035;
  return muted;
}

export function initAudio() {
  if (actx) {
    if (actx.state === 'suspended') actx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    actx = new AC();
    // A soft low drone — the Lantern's heart, barely there.
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 55;
    gain.gain.value = muted ? 0 : 0.035;
    osc.connect(gain).connect(actx.destination);
    osc.start();
    drone = { osc, gain };
    // A slow second voice, a fifth up, for warmth.
    const osc2 = actx.createOscillator();
    const gain2 = actx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.value = 82.4;
    gain2.gain.value = muted ? 0 : 0.012;
    osc2.connect(gain2).connect(actx.destination);
    osc2.start();
  } catch (e) {
    actx = null;
  }
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!actx || muted) return;
  const t0 = actx.currentTime + when;
  const osc = actx.createOscillator();
  const gain = actx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(actx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.08, 'sine', 0.12); },
  scanStart() { tone(520, 0.3, 'sine', 0.1, 0, 780); },
  scanDone() {
    tone(523, 0.25, 'sine', 0.14);
    tone(659, 0.25, 'sine', 0.14, 0.09);
    tone(784, 0.4, 'sine', 0.16, 0.18);
  },
  thud() { tone(90, 0.22, 'triangle', 0.25, 0, 45); },
  flareWarn() {
    tone(220, 0.5, 'sawtooth', 0.06, 0, 180);
    tone(220, 0.5, 'sawtooth', 0.06, 0.55, 180);
  },
  jump() {
    tone(180, 1.4, 'sine', 0.16, 0, 1440);
    tone(360, 1.4, 'triangle', 0.08, 0.1, 2160);
  },
  gameOver() {
    tone(330, 0.5, 'sine', 0.14, 0, 220);
    tone(220, 0.9, 'sine', 0.14, 0.4, 110);
  },
};
