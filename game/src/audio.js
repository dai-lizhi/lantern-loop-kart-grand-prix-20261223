// audio.js — tiny WebAudio synth: engine hum that follows speed, pickup
// chimes, boost whoosh and the finish fanfare. No audio files needed.
export class SoundBank {
  constructor() { this.ctx = null; this.engine = null; this.muted = false; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = this.ctx.createOscillator(); osc.type = 'sawtooth';
      const gain = this.ctx.createGain(); gain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 640;
      osc.connect(filter).connect(gain).connect(this.ctx.destination);
      osc.start();
      this.engine = { osc, gain };
    } catch { this.ctx = null; }
  }
  setEngine(speedRatio, racing) {
    if (!this.engine || this.muted) return;
    const t = this.ctx.currentTime;
    this.engine.osc.frequency.setTargetAtTime(58 + Math.abs(speedRatio) * 165, t, 0.06);
    this.engine.gain.gain.setTargetAtTime(racing ? 0.028 + Math.abs(speedRatio) * 0.03 : 0, t, 0.09);
  }
  tone(freq, dur = 0.14, type = 'sine', vol = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  pickup() { this.tone(880, 0.1, 'triangle'); this.tone(1318, 0.16, 'triangle', 0.12, 0.07); }
  boost() { this.tone(392, 0.22, 'sawtooth', 0.06); this.tone(784, 0.3, 'sawtooth', 0.05, 0.08); }
  spin() { this.tone(660, 0.3, 'square', 0.05); this.tone(330, 0.4, 'square', 0.05, 0.12); }
  count(final) { this.tone(final ? 1046 : 523, final ? 0.42 : 0.16, 'triangle', 0.16); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.14, i * 0.13)); }
}
