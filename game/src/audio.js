// audio.js — every sound is synthesised with WebAudio oscillators, so the game
// ships no audio files and makes no network request. Sounds are unlocked by the
// first user gesture (browsers require one) and can be muted with M.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.cheerNodes = [];
  }

  unlock() {
    if (!this.context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.context = new AudioContext();
      } catch {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopCheer();
    return this.muted;
  }

  tone({ frequency, endFrequency, duration, type = 'sine', gain = 0.15, when = 0 }) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    }
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(amp).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  // A short low thump when a foot meets the ball.
  playKick(power = 1) {
    this.tone({ frequency: 150, endFrequency: 55, duration: 0.12, type: 'triangle', gain: 0.22 * power });
  }

  // A soft tap for a short pass.
  playPass() {
    this.tone({ frequency: 220, endFrequency: 140, duration: 0.08, type: 'triangle', gain: 0.12 });
  }

  // Two-blast referee whistle: kick-off and full time.
  playWhistle(blasts = 2) {
    for (let i = 0; i < blasts; i++) {
      this.tone({ frequency: 2350, duration: 0.28, type: 'square', gain: 0.05, when: i * 0.36 });
    }
  }

  // The crowd roar: a cluster of detuned oscillators swelling and fading.
  playCheer() {
    if (!this.context || this.muted) return;
    this.stopCheer();
    const now = this.context.currentTime;
    const master = this.context.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.16, now + 0.25);
    master.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    master.connect(this.context.destination);
    for (let i = 0; i < 9; i++) {
      const osc = this.context.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 300 + Math.random() * 700;
      const filter = this.context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900 + Math.random() * 900;
      filter.Q.value = 0.6;
      const amp = this.context.createGain();
      amp.gain.value = 0.12;
      osc.connect(filter).connect(amp).connect(master);
      osc.start(now);
      osc.stop(now + 2.7);
      this.cheerNodes.push(osc);
    }
  }

  stopCheer() {
    for (const osc of this.cheerNodes) {
      try { osc.stop(); } catch { /* already stopped */ }
    }
    this.cheerNodes = [];
  }

  // A short rising chirp when the controlled player changes.
  playSwitch() {
    this.tone({ frequency: 520, endFrequency: 760, duration: 0.07, type: 'sine', gain: 0.06 });
  }
}
