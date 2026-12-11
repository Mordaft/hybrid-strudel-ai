declare module '@strudel/core' {
  export interface Hap {
    value: Record<string, unknown>;
    whole?: { begin: { valueOf(): number }; end: { valueOf(): number } };
    part: { begin: { valueOf(): number }; end: { valueOf(): number } };
    duration: number;
    hasOnset(): boolean;
  }

  export interface Pattern {
    queryArc(begin: number, end: number, context?: Record<string, unknown>): Hap[];
    orbit(n: number): Pattern;
    p(id: string): Pattern;
    [key: string]: unknown;
  }

  export function evalScope(...modules: unknown[]): Promise<unknown[]>;
  export function evaluate(
    code: string,
    transpiler?: (input: string, options?: Record<string, unknown>) => { output: string; [key: string]: unknown },
    options?: Record<string, unknown>,
  ): Promise<{ mode: string; pattern: Pattern; meta: Record<string, unknown> }>;
  export function ref(accessor: () => unknown): Pattern;
  export function signal(fn: (t: number) => unknown): Pattern;
  export function createParam(name: string): unknown;
  export function createParams(...names: string[]): Record<string, unknown>;
  export function isControlName(name: string): boolean;
  export function registerControl(names: string | string[], ...aliases: string[]): Record<string, unknown>;
  export function isPattern(val: unknown): val is Pattern;
  export const silence: Pattern;
  export function repl(options: Record<string, unknown>): StrudelRepl;

  export interface StrudelRepl {
    scheduler: {
      cps: number;
      started: boolean;
      now(): number;
      getTime(): number;
      setCps(cps: number): void;
      start(): void;
      stop(): void;
      pause(): void;
      toggle(): void;
    };
    evaluate(code: string, autostart?: boolean, shouldHush?: boolean): Promise<Pattern | undefined>;
    start(): void;
    stop(): void;
    pause(): void;
    toggle(): void;
    setCps(cps: number): void;
    setCode(code: string): void;
    state: {
      code: string;
      activeCode: string;
      pattern?: Pattern;
      started: boolean;
      error?: Error;
      evalError?: Error;
    };
  }
}

declare module '@strudel/mini' {
  export function mini(str: string): unknown;
  export const krill: unknown;
}

declare module '@strudel/tonal' {
  export const packageName: string;
}

declare module '@strudel/transpiler' {
  export function transpiler(
    input: string,
    options?: Record<string, unknown>,
  ): { output: string; miniLocations?: unknown[]; widgets?: unknown[]; labels?: string[] };
  export function evaluate(
    code: string,
    options?: Record<string, unknown>,
  ): Promise<{ mode: string; pattern: unknown; meta: Record<string, unknown> }>;
}

declare module '@strudel/webaudio' {
  import type { StrudelRepl } from '@strudel/core';
  export function webaudioRepl(options?: Record<string, unknown>): StrudelRepl;
  export function webaudioOutput(hap: unknown, t: number, cps: number): unknown;
  export * from 'superdough';
}

declare module 'superdough' {
  export interface SuperdoughOrbit {
    audioContext: AudioContext;
    output: GainNode;
    summingNode: GainNode;
    reverbNode?: AudioNode;
    delayNode?: AudioNode;
    djfNode?: AudioNode;
    disconnect(): void;
  }

  export interface SuperdoughController {
    audioContext: AudioContext;
    nodes: Record<number, SuperdoughOrbit>;
    buses: Record<number, GainNode>;
    output: {
      channelMerger: ChannelMergerNode;
      destinationGain: GainNode;
      connectToDestination(input: AudioNode, channels?: number[]): void;
      reset(): void;
    };
    getOrbit(orbitNum: number, channels?: number[]): SuperdoughOrbit;
    reset(): void;
  }

  export interface SoundTriggerHandle {
    node: AudioNode;
    stop: (stopTime: number) => void;
    nodes?: Record<string, unknown>;
  }

  export function initAudio(options?: Record<string, unknown>): Promise<void>;
  export function getAudioContext(): AudioContext;
  export function setAudioContext(ctx: AudioContext | null): void;
  export function getSuperdoughAudioController(): SuperdoughController;
  export function registerSynthSounds(): void;
  export function registerSound(
    key: string,
    onTrigger: (
      time: number,
      value: Record<string, unknown>,
      onended: () => void,
    ) => SoundTriggerHandle | Promise<SoundTriggerHandle | undefined> | undefined,
    data?: Record<string, unknown>,
  ): void;
  export function samples(sampleMap: string | Record<string, unknown>, baseUrl?: string, options?: Record<string, unknown>): Promise<void>;
  export function getSound(s: string): unknown;
  export function onceEnded(node: AudioScheduledSourceNode, callback: () => void): void;
  export const soundMap: {
    get(): Record<string, unknown>;
    set(val: Record<string, unknown>): void;
    setKey(key: string, val: unknown): void;
  };
}

declare module '@strudel/soundfonts' {
  export function registerSoundfonts(): void;
  export function setSoundfontUrl(url: string): void;
  export function loadSoundfont(url: string): Promise<unknown>;
  export function getFontBufferSource(
    fontName: string,
    value: Record<string, unknown>,
    ac: AudioContext,
  ): Promise<AudioBufferSourceNode>;
  export const soundfontList: {
    instruments: string[];
  };
}
