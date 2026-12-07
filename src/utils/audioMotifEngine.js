/**
 * Web Audio API Engine & Master Clock (v2)
 * Pure, resilient audio engine without toy synthesizers.
 * 
 * Capabilities:
 * 1. Synchronized leitmotif crossfading across alters.
 * 2. 4 Real-Time Alter DSP Filter Chains (Chamber, CAD Surgical, Daylight Punch, Tape Lo-Fi).
 * 3. Track Playback with equal-power gain ramps.
 * 4. Real-Time 60fps FFT Waveform & Amplitude Level provider for ambient visualizer.
 * 5. Global mute/volume controls.
 */

class AudioMotifEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;

    // Filter node chain for alter DSP
    this.filterNode = null;
    this.presenceNode = null;

    // Active audio element & nodes
    this.activeAudio = null;
    this.activeSource = null;
    this.activeGain = null;
    this.currentPlaneId = 'composer';

    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.75;
    this.listeners = new Set();

    // Cache of HTMLAudio elements
    this.audioPool = new Map();

    // Dedicated track player for dossier cues
    this.dossierAudio = null;
    this.dossierGain = null;
    this.activeTrackId = null;

    this.waveBuffer = new Uint8Array(512);
  }

  init() {
    if (this.ctx) return this.ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;

    this.ctx = new AudioContext();

    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);

    // Alter DSP Filters
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'allpass';

    this.presenceNode = this.ctx.createBiquadFilter();
    this.presenceNode.type = 'peaking';
    this.presenceNode.frequency.setValueAtTime(2400, this.ctx.currentTime);
    this.presenceNode.gain.setValueAtTime(0, this.ctx.currentTime);

    // FFT Analyser
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.85;

    // Route: Sources -> DSP Filters -> Master Gain -> Analyser -> Destination
    this.filterNode.connect(this.presenceNode);
    this.presenceNode.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    return this.ctx;
  }

  ensureContext() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    const state = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (err) {
        console.error('AudioMotifEngine listener error:', err);
      }
    });
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.volume,
      currentPlaneId: this.currentPlaneId,
      activeTrackId: this.activeTrackId,
    };
  }

  setVolume(newVol) {
    this.volume = Math.max(0, Math.min(1, newVol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      const targetGain = this.isMuted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
    }
    this.notify();
    return this.isMuted;
  }

  applyAlterDSP(planeId) {
    if (!this.ctx || !this.filterNode || !this.presenceNode) return;
    const now = this.ctx.currentTime;
    const rampTime = 0.4;

    switch (planeId) {
      case 'composer':
        this.filterNode.type = 'allpass';
        this.presenceNode.gain.setTargetAtTime(0, now, rampTime);
        break;

      case 'technologist':
        this.filterNode.type = 'highpass';
        this.filterNode.frequency.setTargetAtTime(240, now, rampTime);
        this.filterNode.Q.setTargetAtTime(1.2, now, rampTime);
        this.presenceNode.gain.setTargetAtTime(2.0, now, rampTime);
        break;

      case 'entrepreneur':
        this.filterNode.type = 'allpass';
        this.presenceNode.type = 'peaking';
        this.presenceNode.frequency.setTargetAtTime(2600, now, rampTime);
        this.presenceNode.gain.setTargetAtTime(4.0, now, rampTime);
        this.presenceNode.Q.setTargetAtTime(1.2, now, rampTime);
        break;

      case 'chronicler':
        this.filterNode.type = 'lowpass';
        this.filterNode.frequency.setTargetAtTime(1800, now, rampTime);
        this.filterNode.Q.setTargetAtTime(0.8, now, rampTime);
        this.presenceNode.gain.setTargetAtTime(-2.0, now, rampTime);
        break;

      default:
        this.filterNode.type = 'allpass';
        this.presenceNode.gain.setTargetAtTime(0, now, rampTime);
    }
  }

  async switchPlaneMotif(planeId, audioSrc) {
    this.ensureContext();
    if (!this.ctx || !audioSrc) return;

    this.currentPlaneId = planeId;
    this.applyAlterDSP(planeId);

    if (this.activeAudio && !this.activeAudio.paused && this.activeAudio.src.includes(audioSrc)) {
      return;
    }

    try {
      let audioEl = this.audioPool.get(audioSrc);
      if (!audioEl) {
        audioEl = new Audio(audioSrc);
        audioEl.crossOrigin = 'anonymous';
        audioEl.loop = true;
        this.audioPool.set(audioSrc, audioEl);
      }

      const newGain = this.ctx.createGain();
      newGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      const source = this.ctx.createMediaElementSource(audioEl);
      source.connect(newGain);
      newGain.connect(this.filterNode);

      const playPromise = audioEl.play();
      if (playPromise !== undefined) {
        await playPromise;
      }

      const now = this.ctx.currentTime;
      newGain.gain.setTargetAtTime(1.0, now, 0.5);

      if (this.activeGain && this.activeAudio) {
        const oldGain = this.activeGain;
        const oldAudio = this.activeAudio;
        oldGain.gain.setTargetAtTime(0.0001, now, 0.4);
        setTimeout(() => {
          try {
            oldAudio.pause();
          } catch (e) {
            console.warn('Pause error', e);
          }
        }, 450);
      }

      this.activeAudio = audioEl;
      this.activeGain = newGain;
      this.activeSource = source;
      this.isPlaying = true;
      this.notify();
    } catch (err) {
      console.warn('AudioMotifEngine switch error:', err);
    }
  }

  async playTrack(trackId, audioSrc) {
    this.ensureContext();
    if (!this.ctx || !audioSrc) return;

    if (this.activeTrackId === trackId && this.dossierAudio && !this.dossierAudio.paused) {
      this.dossierAudio.pause();
      this.activeTrackId = null;
      this.notify();
      return;
    }

    try {
      // Pause ambient background motif so two tracks never clash
      if (this.activeAudio && !this.activeAudio.paused) {
        this.activeAudio.pause();
      }

      if (this.dossierAudio) {
        this.dossierAudio.pause();
      }

      const audioEl = new Audio(audioSrc);
      audioEl.crossOrigin = 'anonymous';

      const trackGain = this.ctx.createGain();
      trackGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      const source = this.ctx.createMediaElementSource(audioEl);
      source.connect(trackGain);
      trackGain.connect(this.filterNode);

      audioEl.onended = () => {
        this.activeTrackId = null;
        this.notify();
      };

      await audioEl.play();

      this.dossierAudio = audioEl;
      this.dossierGain = trackGain;
      this.activeTrackId = trackId;
      this.notify();
    } catch (err) {
      console.warn('PlayTrack error:', err);
    }
  }

  getTrackProgress() {
    if (!this.dossierAudio || !this.activeTrackId) {
      return { currentTime: 0, duration: 0, ratio: 0 };
    }
    const duration = Number.isFinite(this.dossierAudio.duration) ? this.dossierAudio.duration : 0;
    const currentTime = this.dossierAudio.currentTime || 0;
    return {
      currentTime,
      duration,
      ratio: duration > 0 ? currentTime / duration : 0,
    };
  }

  seekTrack(ratio) {
    if (!this.dossierAudio || !Number.isFinite(this.dossierAudio.duration)) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    this.dossierAudio.currentTime = clamped * this.dossierAudio.duration;
  }

  skipBy(deltaSec) {
    if (!this.dossierAudio || !Number.isFinite(this.dossierAudio.duration)) return;
    const next = Math.max(0, Math.min(this.dossierAudio.duration, this.dossierAudio.currentTime + deltaSec));
    this.dossierAudio.currentTime = next;
  }

  /**
   * Returns 4 normalized frequency band energies [0..1] for the 4 violin strings
   */
  getBandEnergies() {
    if (!this.analyser || !this.activeTrackId) return [0, 0, 0, 0];
    if (!this.freqBuffer) {
      this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);
    }
    this.analyser.getByteFrequencyData(this.freqBuffer);

    // Musical frequency ranges across 512 bins (~43Hz per bin at 44.1kHz)
    const ranges = [
      [1, 6],    // G string: Bass / Low warmth
      [6, 18],   // D string: Low-Mids / Cello & Violin body
      [18, 45],  // A string: Upper-Mids / Melody
      [45, 110], // E string: Highs / Bow air & harmonics
    ];

    return ranges.map(([start, end]) => {
      let sum = 0;
      for (let i = start; i < end; i++) {
        sum += this.freqBuffer[i] || 0;
      }
      return Math.min(1, sum / ((end - start) * 210));
    });
  }

  /**
   * Returns N logarithmically-spaced frequency energies [0..1] for the Grand Piano soundboard
   */
  getSpectrumBins(count = 36) {
    if (!this.analyser || !this.activeTrackId) return new Array(count).fill(0);
    if (!this.freqBuffer) {
      this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);
    }
    this.analyser.getByteFrequencyData(this.freqBuffer);

    const bins = new Array(count);
    const maxBin = Math.min(160, this.freqBuffer.length - 1);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      // Logarithmic curve so bass & mid piano keys map naturally across width
      const idx = Math.max(1, Math.floor(Math.pow(maxBin, t)));
      const val = (this.freqBuffer[idx] || 0) / 235;
      bins[i] = Math.min(1, val);
    }
    return bins;
  }

  /**
   * Real-time waveform data for 60fps oscilloscope rendering
   */
  getWaveformData(buffer) {
    if (!this.analyser) return null;
    this.analyser.getByteTimeDomainData(buffer);
    return buffer;
  }

  /**
   * Real-time RMS audio level (0 to 1) for subtle visual breathing
   */
  getAudioLevel() {
    if (!this.analyser || !this.activeTrackId) return 0;
    this.analyser.getByteTimeDomainData(this.waveBuffer);
    let sum = 0;
    for (let i = 0; i < this.waveBuffer.length; i++) {
      const val = (this.waveBuffer[i] - 128) / 128;
      sum += val * val;
    }
    const rms = Math.sqrt(sum / this.waveBuffer.length);
    return Math.min(1, rms * 3.5);
  }
}

const motifEngine = new AudioMotifEngine();
export default motifEngine;
