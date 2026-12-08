import { getAudioContext, getSuperdoughAudioController } from 'superdough';

export interface OrbitStripState {
  orbit: number;
  gain: number;
  muted: boolean;
  solo: boolean;
  stripGain: GainNode;
  analyser: AnalyserNode;
  timeBuffer: Float32Array<ArrayBuffer>;
  freqBuffer: Uint8Array<ArrayBuffer>;
}

/**
 * Intercepts Superdough orbits to provide:
 * - 0ms click-free channel fader gain (even mid-sustained note!)
 * - Instant Mute / Solo without re-evaluating Strudel patterns
 * - Per-stem RMS / peak VU metering via isolated AnalyserNodes
 * - Master tap AnalyserNode for Oscilloscope & FFT visualization
 */
export class OrbitMixer {
  private readonly strips = new Map<number, OrbitStripState>();
  private masterAnalyser: AnalyserNode | null = null;
  private masterTimeBuffer: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(1024 * 4));
  private masterFreqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(512));
  private installedController: unknown = null;

  ensureMasterTap(): AnalyserNode | null {
    const controller = getSuperdoughAudioController();
    const ac = getAudioContext();
    if (!controller || !ac) return null;

    if (!this.masterAnalyser || this.installedController !== controller) {
      this.strips.clear();
      this.installedController = controller;
      const analyser = ac.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.78;
      controller.output.destinationGain.connect(analyser);
      this.masterAnalyser = analyser;
      this.masterTimeBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      this.masterFreqBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    }

    return this.masterAnalyser;
  }

  ensureOrbitStrip(orbitNum: number, initialGain = 0.85): OrbitStripState {
    this.ensureMasterTap();
    const existing = this.strips.get(orbitNum);
    if (existing) return existing;

    const controller = getSuperdoughAudioController();
    const ac = getAudioContext();
    const orbit = controller.getOrbit(orbitNum);

    // Rewire: orbit.output -> stripGain -> (analyser + destination)
    // Preserves orbit.summingNode -> orbit.output and Superdough's .duck()/.djf()!
    orbit.output.disconnect();

    const stripGain = new GainNode(ac, {
      gain: initialGain,
      channelCount: 2,
      channelCountMode: 'explicit',
    });

    const analyser = ac.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.74;

    orbit.output.connect(stripGain);
    stripGain.connect(analyser);
    controller.output.connectToDestination(stripGain);

    const state: OrbitStripState = {
      orbit: orbitNum,
      gain: initialGain,
      muted: false,
      solo: false,
      stripGain,
      analyser,
      timeBuffer: new Float32Array(new ArrayBuffer(analyser.fftSize * 4)),
      freqBuffer: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
    };

    this.strips.set(orbitNum, state);
    this.applySoloMuteMatrix();
    return state;
  }

  setGain(orbitNum: number, gain: number): void {
    const clamped = Math.max(0, Math.min(1.5, gain));
    const strip = this.ensureOrbitStrip(orbitNum, clamped);
    strip.gain = clamped;
    this.applySoloMuteMatrix();
  }

  setMuted(orbitNum: number, muted: boolean): void {
    const strip = this.ensureOrbitStrip(orbitNum);
    strip.muted = muted;
    this.applySoloMuteMatrix();
  }

  setSolo(orbitNum: number, solo: boolean): void {
    const strip = this.ensureOrbitStrip(orbitNum);
    strip.solo = solo;
    this.applySoloMuteMatrix();
  }

  muteAll(muted: boolean): void {
    for (const strip of this.strips.values()) {
      strip.muted = muted;
    }
    this.applySoloMuteMatrix();
  }

  getStrip(orbitNum: number): OrbitStripState | undefined {
    return this.strips.get(orbitNum);
  }

  /** Computes linear RMS (0..1) for a specific stem orbit without heap allocations. */
  readOrbitRms(orbitNum: number): number {
    const strip = this.strips.get(orbitNum);
    if (!strip) return 0;
    strip.analyser.getFloatTimeDomainData(strip.timeBuffer);
    let sum = 0;
    const buf = strip.timeBuffer;
    for (let i = 0; i < buf.length; i++) {
      const v = buf[i];
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / buf.length) * 2.4);
  }

  readOrbitAnalysis(orbitNum: number): {
    timeDomain: Float32Array<ArrayBuffer>;
    frequency: Uint8Array<ArrayBuffer>;
    rms: number;
  } {
    const strip = this.strips.get(orbitNum);
    if (!strip) {
      return {
        timeDomain: this.masterTimeBuffer,
        frequency: this.masterFreqBuffer,
        rms: 0,
      };
    }
    strip.analyser.getFloatTimeDomainData(strip.timeBuffer);
    strip.analyser.getByteFrequencyData(strip.freqBuffer);
    let sum = 0;
    const buf = strip.timeBuffer;
    for (let i = 0; i < buf.length; i++) {
      const v = buf[i];
      sum += v * v;
    }
    return {
      timeDomain: strip.timeBuffer,
      frequency: strip.freqBuffer,
      rms: Math.min(1, Math.sqrt(sum / buf.length) * 2.4),
    };
  }

  readMasterAnalysis(): {
    timeDomain: Float32Array<ArrayBuffer>;
    frequency: Uint8Array<ArrayBuffer>;
    peak: number;
  } {
    if (!this.masterAnalyser) {
      return {
        timeDomain: this.masterTimeBuffer,
        frequency: this.masterFreqBuffer,
        peak: 0,
      };
    }
    this.masterAnalyser.getFloatTimeDomainData(this.masterTimeBuffer);
    this.masterAnalyser.getByteFrequencyData(this.masterFreqBuffer);
    let peak = 0;
    for (let i = 0; i < this.masterTimeBuffer.length; i++) {
      const a = Math.abs(this.masterTimeBuffer[i]);
      if (a > peak) peak = a;
    }
    return {
      timeDomain: this.masterTimeBuffer,
      frequency: this.masterFreqBuffer,
      peak: Math.min(1, peak),
    };
  }

  private applySoloMuteMatrix(): void {
    const ac = getAudioContext();
    if (!ac) return;
    const now = ac.currentTime;
    let anySolo = false;
    for (const strip of this.strips.values()) {
      if (strip.solo) {
        anySolo = true;
        break;
      }
    }

    for (const strip of this.strips.values()) {
      const audible = anySolo ? strip.solo && !strip.muted : !strip.muted;
      // Perceptual logarithmic gain curve on fader
      const perceptual = strip.gain <= 0.001 ? 0 : Math.pow(strip.gain, 1.5);
      const target = audible ? perceptual : 0;
      strip.stripGain.gain.setTargetAtTime(target, now, 0.012);
    }
  }
}

export const orbitMixer = new OrbitMixer();
