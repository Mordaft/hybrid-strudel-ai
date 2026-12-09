export interface PluginParamSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  curve: 'linear' | 'log';
  unit?: string;
}

export type FmAlgorithmId = 'cascade' | 'dual-stack' | 'branch' | 'parallel';

export interface StemFrameSnapshot {
  id: string;
  label: string;
  orbit: number;
  color: string;
  rms: number;
  muted: boolean;
  solo: boolean;
}

export interface FmOperatorSnapshot {
  id: 1 | 2 | 3 | 4;
  ratio: number;
  index: number;
  decay: number;
  active: boolean;
}

export interface FmRoutingEdge {
  fromOp: 1 | 2 | 3 | 4;
  /** 0 = Carrier Audio Output, 1..3 = Target Operator */
  toOp: 0 | 1 | 2 | 3;
  amount: number;
}

/**
 * Pre-allocated per-frame state passed at 60fps to the active VisualCartridgePlugin.
 * All TypedArrays are reused across frames to guarantee zero GC pressure.
 */
export interface VisualFrameState {
  time: number;
  dt: number;
  bpm: number;
  cycle: number;
  /** 0..15 while playing, -1 while stopped */
  step16: number;
  isPlaying: boolean;
  scopeSource: 'master' | 'stem';
  timeDomain: Float32Array;
  frequency: Uint8Array;
  masterPeak: number;
  activeStem: StemFrameSnapshot | null;
  stems: StemFrameSnapshot[];
  stepMask16: Uint8Array;
  fmAlgorithmId: FmAlgorithmId;
  fmAlgorithmLabel: string;
  fmOperators: FmOperatorSnapshot[];
  fmEdges: FmRoutingEdge[];
  knobsNormalized: Float32Array;
}

export interface VisualPointerEvent {
  type: 'down' | 'move' | 'up' | 'cancel';
  /** Canvas-local CSS X coordinate */
  x: number;
  /** Canvas-local CSS Y coordinate */
  y: number;
  width: number;
  height: number;
  shiftKey: boolean;
  button: number;
}

export interface VisualHostContext {
  setCursor(cursor: string): void;
  onToggleScopeSource(): void;
  onToggleStep(stepIndex: number): void;
  onCycleFmAlgorithm(): void;
  onAdjustFmOperator(
    opId: 1 | 2 | 3 | 4,
    param: 'ratio' | 'index',
    value: number,
    phase: 'start' | 'change' | 'end',
  ): void;
}

export interface VisualCartridgePlugin {
  id: string;
  type: 'visual-cartridge';
  name: string;
  version: string;
  author?: string;
  renderer: 'canvas2d' | 'webgl2';
  params?: PluginParamSpec[];
  mount(canvas: HTMLCanvasElement, host: VisualHostContext): Promise<void> | void;
  render(frame: VisualFrameState): void;
  resize?(width: number, height: number, dpr: number): void;
  onPointer?(ev: VisualPointerEvent): void;
  unmount(): void;
}

export interface DspHostContext {
  audioContext: AudioContext;
  wasmBinary?: ArrayBuffer;
  wasmModule?: WebAssembly.Module;
}

export interface DspVoiceContext {
  audioContext: AudioContext;
  wasmBinary?: ArrayBuffer;
  wasmModule?: WebAssembly.Module;
}

export interface DspSynthPlugin {
  id: string;
  type: 'dsp-synth';
  soundName: string;
  name: string;
  version: string;
  author?: string;
  workletFile?: string;
  wasmFile?: string;
  params: PluginParamSpec[];
  init?(ctx: DspHostContext): Promise<void> | void;
  trigger(
    time: number,
    value: Record<string, unknown>,
    onended: () => void,
    ctx: DspVoiceContext,
  ): {
    node: AudioNode;
    stop: (stopTime: number) => void;
  };
  dispose?(): void;
}
