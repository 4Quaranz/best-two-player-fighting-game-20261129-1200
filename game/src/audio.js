// Ember Clash — synthesised sound, no audio files.
// Every thud, clink and bell is built from oscillators and filtered noise
// at run time. The context only ever starts after a real user gesture, and
// any failure simply turns the sound off instead of breaking the game.
let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.35;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master || muted) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch {
    // Sound is decoration; never let it stop the fight.
  }
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || !master || muted) return;
  try {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  } catch {
    // Sound is decoration; never let it stop the fight.
  }
}

export const sfx = {
  punch() {
    tone(140, 0.09, 'sine', 0.9, 55);
    noiseBurst(0.07, 0.5, 900);
  },
  kick() {
    tone(100, 0.13, 'sine', 1.0, 40);
    noiseBurst(0.1, 0.6, 700);
  },
  block() {
    tone(620, 0.06, 'square', 0.25, 480);
    noiseBurst(0.05, 0.3, 3200);
  },
  whiff() {
    noiseBurst(0.12, 0.22, 1800);
  },
  blast() {
    noiseBurst(0.35, 0.55, 2400);
    tone(320, 0.3, 'sawtooth', 0.22, 900);
  },
  jump() {
    tone(280, 0.12, 'sine', 0.2, 520);
  },
  bell() {
    tone(880, 0.5, 'sine', 0.5);
    tone(1320, 0.4, 'sine', 0.25);
  },
  ko() {
    tone(220, 0.9, 'sawtooth', 0.5, 55);
    tone(110, 1.1, 'sine', 0.7, 38);
    noiseBurst(0.5, 0.7, 500);
  },
  roundWin() {
    tone(523, 0.16, 'sine', 0.4);
    setTimeout(() => tone(659, 0.16, 'sine', 0.4), 150);
    setTimeout(() => tone(784, 0.3, 'sine', 0.45), 300);
  },
};
