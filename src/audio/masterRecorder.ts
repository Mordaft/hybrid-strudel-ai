import { getAudioContext, getSuperdoughAudioController, initAudio } from 'superdough';
import { createSignal } from '../state/signal.ts';

export type RecordingFormat = 'wav' | 'webm';

export interface CompletedRecording {
  blob: Blob;
  url: string;
  filename: string;
  format: RecordingFormat;
  bytes: number;
  durationSec: number;
}

export interface RecorderState {
  recording: boolean;
  format: RecordingFormat;
  elapsedSec: number;
  lastRecording: CompletedRecording | null;
  message: string;
}

export const MASTER_RECORDER_PROCESSOR_NAME = 'strudel-master-recorder';

export const MASTER_RECORDER_WORKLET_CODE = `
class StrudelMasterRecorderProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.active = false;
    this.port.onmessage = (ev) => {
      if (ev.data && typeof ev.data.active === 'boolean') {
        this.active = ev.data.active;
      }
    };
  }
  process(inputs) {
    if (!this.active) return true;
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const chL = input[0];
    const chR = input[1] || input[0];
    if (chL && chL.length > 0) {
      const left = new Float32Array(chL.length);
      left.set(chL);
      const right = new Float32Array(chR.length);
      right.set(chR);
      this.port.postMessage({ left, right }, [left.buffer, right.buffer]);
    }
    return true;
  }
}
registerProcessor('${MASTER_RECORDER_PROCESSOR_NAME}', StrudelMasterRecorderProcessor);
`;

/**
 * Encodes stereo Float32 PCM chunks into a standard 16-bit RIFF WAVE Blob.
 */
export function encodeStereoWav(
  leftChunks: readonly Float32Array[],
  rightChunks: readonly Float32Array[],
  sampleRate: number,
): Blob {
  const totalFrames = leftChunks.reduce((sum, arr) => sum + arr.length, 0);
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = totalFrames * blockAlign;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let c = 0; c < leftChunks.length; c++) {
    const lArr = leftChunks[c];
    const rArr = rightChunks[c] ?? lArr;
    for (let i = 0; i < lArr.length; i++) {
      const l = Math.max(-1, Math.min(1, lArr[i]));
      const r = Math.max(-1, Math.min(1, rArr[i] ?? l));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 4;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export class MasterAudioRecorder {
  readonly state = createSignal<RecorderState>({
    recording: false,
    format: 'wav',
    elapsedSec: 0,
    lastRecording: null,
    message: 'Listo para grabar la salida Master en .WAV (16-bit PCM) o .WEBM (Opus).',
  });

  private workletNode: AudioWorkletNode | null = null;
  private workletLoadedContexts = new WeakSet<AudioContext>();
  private mediaRecorder: MediaRecorder | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private webmChunks: Blob[] = [];
  private wavLeft: Float32Array[] = [];
  private wavRight: Float32Array[] = [];
  private startedAt = 0;
  private tickTimer: number | undefined;
  private activeFormat: RecordingFormat = 'wav';

  setFormat(format: RecordingFormat): void {
    if (this.state.value.recording) return;
    this.activeFormat = format;
    this.state.update((prev) => ({ ...prev, format }));
  }

  async start(format: RecordingFormat = this.activeFormat): Promise<void> {
    if (this.state.value.recording) return;
    this.activeFormat = format;

    await initAudio();
    const ac = getAudioContext();
    if (ac.state === 'suspended') {
      await ac.resume();
    }
    const masterTap = getSuperdoughAudioController().output.destinationGain;

    if (format === 'wav') {
      await this.ensureWorkletTap(ac, masterTap);
      this.wavLeft = [];
      this.wavRight = [];
      this.workletNode?.port.postMessage({ active: true });
    } else {
      if (typeof MediaRecorder === 'undefined') {
        throw new Error('MediaRecorder no disponible en este navegador. Usa formato .WAV.');
      }
      this.mediaDest = ac.createMediaStreamDestination();
      masterTap.connect(this.mediaDest);
      this.webmChunks = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      this.mediaRecorder = new MediaRecorder(this.mediaDest.stream, { mimeType });
      this.mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) this.webmChunks.push(ev.data);
      };
      this.mediaRecorder.start(250);
    }

    this.startedAt = performance.now();
    this.state.update((prev) => ({
      ...prev,
      recording: true,
      format,
      elapsedSec: 0,
      message: `Grabando Master (${format.toUpperCase()})...`,
    }));

    this.tickTimer = window.setInterval(() => {
      const elapsedSec = Math.floor((performance.now() - this.startedAt) / 1000);
      this.state.update((prev) => ({ ...prev, elapsedSec }));
    }, 250);
  }

  async stop(): Promise<CompletedRecording | null> {
    if (!this.state.value.recording) return null;
    window.clearInterval(this.tickTimer);

    const durationSec = Math.max(0.1, (performance.now() - this.startedAt) / 1000);
    const ac = getAudioContext();
    let blob: Blob;

    if (this.activeFormat === 'wav') {
      this.workletNode?.port.postMessage({ active: false });
      blob = encodeStereoWav(this.wavLeft, this.wavRight, ac.sampleRate);
      this.wavLeft = [];
      this.wavRight = [];
    } else {
      blob = await new Promise<Blob>((resolve) => {
        const mr = this.mediaRecorder;
        if (!mr) {
          resolve(new Blob([], { type: 'audio/webm' }));
          return;
        }
        mr.onstop = () => {
          resolve(new Blob(this.webmChunks, { type: mr.mimeType || 'audio/webm' }));
        };
        mr.stop();
      });
      if (this.mediaDest) {
        try {
          getSuperdoughAudioController().output.destinationGain.disconnect(this.mediaDest);
        } catch {
          // already disconnected
        }
        this.mediaDest = null;
      }
      this.mediaRecorder = null;
    }

    const prevUrl = this.state.value.lastRecording?.url;
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `strudel-ai-master-${stamp}.${this.activeFormat}`;
    const url = URL.createObjectURL(blob);
    const completed: CompletedRecording = {
      blob,
      url,
      filename,
      format: this.activeFormat,
      bytes: blob.size,
      durationSec,
    };

    this.state.set({
      recording: false,
      format: this.activeFormat,
      elapsedSec: Math.round(durationSec),
      lastRecording: completed,
      message: `Grabación lista: ${filename} (${(blob.size / 1024).toFixed(1)} KB, ${durationSec.toFixed(1)}s).`,
    });

    return completed;
  }

  downloadLast(): boolean {
    const rec = this.state.value.lastRecording;
    if (!rec) return false;
    const a = document.createElement('a');
    a.href = rec.url;
    a.download = rec.filename;
    a.click();
    return true;
  }

  private async ensureWorkletTap(ac: AudioContext, masterTap: AudioNode): Promise<void> {
    if (this.workletNode && this.workletLoadedContexts.has(ac)) return;

    if (!this.workletLoadedContexts.has(ac)) {
      const blob = new Blob([MASTER_RECORDER_WORKLET_CODE], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      try {
        await ac.audioWorklet.addModule(url);
        this.workletLoadedContexts.add(ac);
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    this.workletNode = new AudioWorkletNode(ac, MASTER_RECORDER_PROCESSOR_NAME, {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCount: 2,
      channelCountMode: 'explicit',
    });

    this.workletNode.port.onmessage = (ev: MessageEvent<{ left: Float32Array; right: Float32Array }>) => {
      if (this.state.value.recording && ev.data?.left) {
        this.wavLeft.push(ev.data.left);
        this.wavRight.push(ev.data.right);
      }
    };

    // Route through a zero-gain sink so Chromium never optimizes out the tap
    const silentSink = ac.createGain();
    silentSink.gain.value = 0;
    masterTap.connect(this.workletNode);
    this.workletNode.connect(silentSink);
    silentSink.connect(ac.destination);
  }
}

export const masterRecorder = new MasterAudioRecorder();
