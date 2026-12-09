import { createSignal } from './signal.ts';

export type TransportState = 'stopped' | 'playing' | 'paused';
export type AiProviderMode = 'openai-compat' | 'webllm' | 'algo-only';

export interface StemMeta {
  id: string;
  label: string;
  orbit: number;
  color: string;
  muted: boolean;
  solo: boolean;
  gain: number;
  lineStart: number;
  lineEnd: number;
  stmtStart: number;
  stmtEnd: number;
}

export interface AiEndpointConfig {
  mode: AiProviderMode;
  baseUrl: string;
  model: string;
  temperature: number;
  status: 'idle' | 'ready' | 'generating' | 'error';
  statusMessage: string;
}

export interface TelemetryState {
  dspLoadPercent: number;
  heapMb: number | null;
  cycle: number;
  masterPeak: number;
}

export const STEM_PALETTE = ['#22d3ee', '#f59e0b', '#60a5fa', '#a78bfa', '#34d399', '#fb7185'] as const;

export const INITIAL_CODE = `$kick: s("bd*4")
  .bank("core909")
  .gain(0.95)

$bass: n("0 3 5 [7 10]")
  .scale("F:minor")
  .s("acid303")
  .lpf(k5)
  .resonance(k6)
  .decay(k4)
  .gain(0.75)

$arp: note("F3 Ab3 C4 Eb4 G4")
  .s("sine")
  .fm(k3)
  .fmh(k2)
  .delay(k8)
  .delayfeedback(0.45)
  .room(k7)
  .gain(0.48)

$perc: s("~ hh [~ hh] oh")
  .bank("core909")
  .gain(0.65)
  .pan(sine.slow(4))`;

export const appStore = {
  transport: createSignal<TransportState>('stopped'),
  bpm: createSignal<number>(128),
  swing: createSignal<number>(12),
  key: createSignal<string>('F:minor'),
  code: createSignal<string>(INITIAL_CODE),
  stems: createSignal<StemMeta[]>([]),
  activeStemId: createSignal<string | null>('$bass'),
  evalError: createSignal<string | null>(null),
  telemetry: createSignal<TelemetryState>({
    dspLoadPercent: 0,
    heapMb: null,
    cycle: 0,
    masterPeak: 0,
  }),
  aiConfig: createSignal<AiEndpointConfig>({
    mode: 'openai-compat',
    baseUrl: 'http://localhost:1234/v1',
    model: 'gemma4-26b-e4b-it-qat@q4_k_xl',
    temperature: 0.25,
    status: 'ready',
    statusMessage: 'LM STUDIO // GEMMA4-26B',
  }),
  workspaceName: createSignal<string | null>(null),
};
