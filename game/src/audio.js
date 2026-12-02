// audio.js — tiny WebAudio synth sounds, all generated in code (no audio files).
// Sounds are a garnish: the game plays fully muted, and nothing breaks when
// AudioContext is unavailable (headless screenshots, for example).
export class Sounds {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
  tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound never blocks play.
    }
  }
  plant() { this.tone(320, 0.12, 'triangle', 0.14); this.tone(480, 0.1, 'triangle', 0.1, 0.07); }
  water() { this.tone(900, 0.25, 'sine', 0.05); this.tone(620, 0.3, 'sine', 0.06, 0.08); }
  harvest() { this.tone(660, 0.1, 'triangle', 0.12); this.tone(880, 0.14, 'triangle', 0.12, 0.08); }
  coin() { this.tone(1320, 0.09, 'square', 0.05); this.tone(1760, 0.16, 'square', 0.05, 0.07); }
  day() { this.tone(523, 0.18, 'sine', 0.1); this.tone(784, 0.25, 'sine', 0.1, 0.12); }
  error() { this.tone(180, 0.15, 'sawtooth', 0.06); }
  click() { this.tone(700, 0.05, 'square', 0.04); }
}
