// Ember Clash — every sound is synthesised with WebAudio: no audio files,
// nothing loaded over the network. Created lazily on the first key press so
// browsers allow it, and silenced entirely with M.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, slideTo, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(volume || 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, filterFreq, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.value = volume || 0.5;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  punch() { this.noise(0.09, 900, 0.9); this.tone(160, 0.1, 'triangle', 60, 0.7); }
  kick() { this.noise(0.13, 700, 1.0); this.tone(120, 0.14, 'triangle', 45, 0.8); }
  block() { this.tone(740, 0.07, 'square', 520, 0.25); this.noise(0.05, 3200, 0.3); }
  whiff() { this.noise(0.07, 2400, 0.25); }
  jump() { this.noise(0.12, 1800, 0.2); }
  blast() { this.tone(320, 0.35, 'sawtooth', 90, 0.5); this.noise(0.3, 1400, 0.6); }
  hit() { this.noise(0.06, 1500, 0.5); }
  bell() { this.tone(880, 0.5, 'sine', 880, 0.5); this.tone(1320, 0.4, 'sine', 1320, 0.25); }
  ko() {
    this.tone(392, 0.22, 'square', 392, 0.4);
    this.tone(311, 0.22, 'square', 311, 0.4);
    this.tone(233, 0.5, 'square', 220, 0.45);
    this.noise(0.4, 500, 0.8);
  }
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.28, 'triangle', freq, 0.45), i * 130);
    });
  }
}
