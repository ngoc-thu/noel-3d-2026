// Procedural Web Audio API — Lush Orchestral Winter Pad + Crystalline Music Box & Festive SFX

const NOTE_FREQ = {
  C3: 130.81, G3: 196.0,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

// "Silent Night" (Đêm Thánh Vô Cùng) crystalline music box sequence
const MELODY = [
  { n: 'G4', b: 'C4', d: 0.75 }, { n: 'A4', b: null, d: 0.25 }, { n: 'G4', b: null, d: 0.5 }, { n: 'E4', b: 'G4', d: 1.5 },
  { n: 'G4', b: 'C4', d: 0.75 }, { n: 'A4', b: null, d: 0.25 }, { n: 'G4', b: null, d: 0.5 }, { n: 'E4', b: 'G4', d: 1.5 },
  { n: 'D5', b: 'G4', d: 1.0 }, { n: 'D5', b: null, d: 0.5 }, { n: 'B4', b: 'G4', d: 1.5 },
  { n: 'C5', b: 'C4', d: 1.0 }, { n: 'C5', b: null, d: 0.5 }, { n: 'G4', b: 'E4', d: 1.5 },
  { n: 'A4', b: 'F4', d: 1.0 }, { n: 'A4', b: null, d: 0.5 }, { n: 'C5', b: 'F4', d: 0.75 }, { n: 'B4', b: null, d: 0.25 }, { n: 'A4', b: null, d: 0.5 },
  { n: 'G4', b: 'C4', d: 0.75 }, { n: 'A4', b: null, d: 0.25 }, { n: 'G4', b: null, d: 0.5 }, { n: 'E4', b: 'G4', d: 1.5 },
  { n: 'D5', b: 'G4', d: 1.0 }, { n: 'D5', b: null, d: 0.5 }, { n: 'F5', b: 'G4', d: 0.75 }, { n: 'D5', b: null, d: 0.25 }, { n: 'B4', b: null, d: 0.5 },
  { n: 'C5', b: 'C4', d: 1.5 }, { n: 'E5', b: 'G4', d: 1.5 },
  { n: 'C5', b: 'C4', d: 0.5 }, { n: 'G4', b: null, d: 0.5 }, { n: 'E4', b: null, d: 0.5 },
  { n: 'G4', b: 'G4', d: 0.75 }, { n: 'F4', b: null, d: 0.25 }, { n: 'D4', b: null, d: 0.5 }, { n: 'C4', b: 'C4', d: 2.2 },
];

export class FestiveAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.padGain = null;
    this.padOscs = [];
    this.isPlaying = false;
    this.timerId = null;
    this.stepIndex = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  startAmbientPad() {
    if (!this.ctx || this.padOscs.length > 0) return;
    const now = this.ctx.currentTime;

    this.padGain = this.ctx.createGain();
    this.padGain.gain.setValueAtTime(0.0001, now);
    this.padGain.gain.linearRampToValueAtTime(0.085, now + 2.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, now);

    // Slow breathing orchestral shimmer LFO
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    filter.connect(this.padGain);
    this.padGain.connect(this.masterGain);

    // Ethereal Cmaj9 celestial chord pad (C3, G3, D4, E4, B4)
    const freqs = [NOTE_FREQ.C3, NOTE_FREQ.G3, NOTE_FREQ.D4, NOTE_FREQ.E4, NOTE_FREQ.B4];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((idx - 2) * 4.5, now);
      osc.connect(filter);
      osc.start(now);
      this.padOscs.push(osc);
    });
    this.padOscs.push(lfo);
  }

  stopAmbientPad() {
    if (!this.ctx || this.padOscs.length === 0) return;
    const now = this.ctx.currentTime;
    if (this.padGain) {
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.setTargetAtTime(0.0001, now, 0.35);
    }
    const oldOscs = this.padOscs;
    this.padOscs = [];
    setTimeout(() => {
      oldOscs.forEach((o) => {
        try { o.stop(); } catch { /* ignore */ }
      });
    }, 1200);
  }

  playBellNote(freq, duration = 1.8, volume = 0.2, startOffset = 0) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime + startOffset;

    const partials = [
      { mult: 1.0, amp: 1.0, decay: duration },
      { mult: 2.0, amp: 0.26, decay: duration * 0.62 },
      { mult: 3.005, amp: 0.09, decay: duration * 0.34 },
    ];

    partials.forEach((p) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.mult, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume * p.amp, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + p.decay + 0.06);
    });
  }

  toggleMusic() {
    if (this.isPlaying) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  startMusic() {
    this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.startAmbientPad();
    this.scheduleNextNote();
  }

  stopMusic() {
    this.isPlaying = false;
    this.stopAmbientPad();
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  scheduleNextNote() {
    if (!this.isPlaying) return;
    const item = MELODY[this.stepIndex];
    const tempoSec = 0.56;

    if (item.n && NOTE_FREQ[item.n]) {
      this.playBellNote(NOTE_FREQ[item.n] * 2, item.d * tempoSec * 2.1, 0.19);
    }
    if (item.b && NOTE_FREQ[item.b]) {
      this.playBellNote(NOTE_FREQ[item.b], item.d * tempoSec * 2.6, 0.12);
    }

    this.stepIndex = (this.stepIndex + 1) % MELODY.length;
    this.timerId = setTimeout(() => this.scheduleNextNote(), item.d * tempoSec * 1000);
  }

  playSparkleChime() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    ['C6', 'E6', 'G5', 'D6'].forEach((n, idx) => {
      this.playBellNote(NOTE_FREQ[n], 0.95, 0.085, idx * 0.05);
    });
  }

  playWishLaunch() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    ['C5', 'E5', 'G5', 'B5', 'C6', 'E6'].forEach((n, idx) => {
      this.playBellNote(NOTE_FREQ[n], 1.5, 0.1, idx * 0.065);
    });
  }

  playFireworkPop() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.38;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.35);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    this.playBellNote(NOTE_FREQ.G5 * 2, 0.9, 0.065, 0.04);
    this.playBellNote(NOTE_FREQ.C6, 1.0, 0.055, 0.1);
  }
}
