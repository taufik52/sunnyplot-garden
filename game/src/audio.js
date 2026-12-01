// Sunnyplot Garden — tiny synthesised sounds (Web Audio, no audio files).
// One clear job: every chirp, plip and chime the game plays.
let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  try {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, seconds, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + seconds);
  } catch {
    // Sound is garnish: never break the game.
  }
}

export const sounds = {
  plant() { tone(520, 0.12, 'triangle', 0.07); tone(780, 0.1, 'sine', 0.05, 0.06); },
  water() { tone(300, 0.18, 'sine', 0.05); tone(240, 0.2, 'sine', 0.04, 0.08); },
  harvest() { tone(660, 0.1, 'triangle', 0.07); tone(880, 0.14, 'triangle', 0.07, 0.08); },
  coin() { tone(990, 0.1, 'sine', 0.07); tone(1320, 0.16, 'sine', 0.06, 0.09); },
  error() { tone(180, 0.15, 'square', 0.04); },
  day() { tone(392, 0.12, 'triangle', 0.06); tone(523, 0.12, 'triangle', 0.06, 0.1); tone(659, 0.18, 'triangle', 0.06, 0.2); },
  click() { tone(700, 0.05, 'sine', 0.04); },
};
