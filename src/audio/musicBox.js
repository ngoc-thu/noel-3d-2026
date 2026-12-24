// Procedural Web Audio API Christmas Music Box & Festive SFX
// Zero external MP3 dependencies — instant crystalline celesta & bell tones

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

// Gentle Music Box arrangement of "Silent Night" (Đêm Thánh Vô Cùng) + "We Wish You a Merry Christmas"
const MELODY = [
  // Silent Night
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
    this.isPlaying = false;
    this.timerId = null;
    this.stepIndex = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.26;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playBellNote(freq, duration = 1.6, volume = 0.22, startOffset = 0) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime + startOffset;

    // Warm celesta fundamental + crystalline 2nd & 3rd bell partials
    const partials = [
      { mult: 1.0, amp: 1.0, decay: duration },
      { mult: 2.0, amp: 0.28, decay: duration * 0.6 },
      { mult: 3.01, amp: 0.1, decay: duration * 0.35 },
    ];

    partials.forEach((p) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.mult, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume * p.amp, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + p.decay + 0.05);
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
    this.scheduleNextNote();
  }

  stopMusic() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  scheduleNextNote() {
    if (!this.isPlaying) return;
    const item = MELODY[this.stepIndex];
    const tempoSec = 0.52;

    if (item.n && NOTE_FREQ[item.n]) {
      this.playBellNote(NOTE_FREQ[item.n] * 2, item.d * tempoSec * 1.9, 0.2);
    }
    if (item.b && NOTE_FREQ[item.b]) {
      this.playBellNote(NOTE_FREQ[item.b], item.d * tempoSec * 2.4, 0.13);
    }

    this.stepIndex = (this.stepIndex + 1) % MELODY.length;
    this.timerId = setTimeout(() => this.scheduleNextNote(), item.d * tempoSec * 1000);
  }

  playSparkleChime() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const notes = ['C6', 'E6', 'G5', 'D6'];
    notes.forEach((n, idx) => {
      this.playBellNote(NOTE_FREQ[n], 0.9, 0.09, idx * 0.055);
    });
  }

  playWishLaunch() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const arpeggio = ['C5', 'E5', 'G5', 'B5', 'C6'];
    arpeggio.forEach((n, idx) => {
      this.playBellNote(NOTE_FREQ[n], 1.4, 0.11, idx * 0.07);
    });
  }

  playFireworkPop() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Soft filtered noise burst + shimmering golden chime
    const bufferSize = this.ctx.sampleRate * 0.35;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.32);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Subtle magical sparkle tail
    this.playBellNote(NOTE_FREQ.G5 * 2, 0.8, 0.07, 0.04);
    this.playBellNote(NOTE_FREQ.C6, 0.9, 0.06, 0.1);
  }
}
