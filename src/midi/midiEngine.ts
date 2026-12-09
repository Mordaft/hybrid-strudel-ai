import { createSignal } from '../state/signal.ts';
import type {
  MidiInputMode,
  MidiMappingRule,
  MidiMappingTransform,
  MidiProfile,
} from './profileSchema.ts';
import { midiProfileStore } from './profileStore.ts';
import { midiTargetRegistry, triggerLiveMidiNoteAudition } from './targetRegistry.ts';

export interface ParsedMidiMessage {
  type: 'noteon' | 'noteoff' | 'cc' | 'pitchbend' | 'other';
  /** 1-based MIDI channel (1..16) */
  channel: number;
  number: number;
  /** 0..127 for CC/Note, or 0..16383 for PitchBend */
  value: number;
}

export interface MidiActivityEvent {
  timestamp: number;
  deviceName: string;
  summary: string;
  targetId?: string;
}

export interface MidiEngineState {
  supported: boolean;
  connected: boolean;
  inputs: Array<{ id: string; name: string; manufacturer: string }>;
  outputs: Array<{ id: string; name: string }>;
  activeProfile: MidiProfile | null;
  activeProfileSource: 'workspace' | 'user-override' | 'community' | null;
  hasCommunityBase: boolean;
  learnTargetId: string | null;
  lastActivity: MidiActivityEvent | null;
  statusMessage: string;
}

/**
 * Pure MIDI packet parser for Note On/Off, CC (7-bit), and PitchBend (14-bit).
 */
export function parseMidiPacket(data: Uint8Array | readonly number[]): ParsedMidiMessage {
  if (data.length < 2) {
    return { type: 'other', channel: 1, number: 0, value: 0 };
  }
  const status = data[0] & 0xf0;
  const channel = (data[0] & 0x0f) + 1;
  const d1 = data[1] & 0x7f;
  const d2 = data.length > 2 ? data[2] & 0x7f : 0;

  if (status === 0x90) {
    return {
      type: d2 > 0 ? 'noteon' : 'noteoff',
      channel,
      number: d1,
      value: d2,
    };
  }
  if (status === 0x80) {
    return { type: 'noteoff', channel, number: d1, value: d2 };
  }
  if (status === 0xb0) {
    return { type: 'cc', channel, number: d1, value: d2 };
  }
  if (status === 0xe0) {
    const val14 = d1 | (d2 << 7);
    return { type: 'pitchbend', channel, number: 0, value: val14 };
  }
  return { type: 'other', channel, number: d1, value: d2 };
}

/**
 * Decodes all 3 standard hardware relative MIDI encoder encodings into signed step deltas.
 */
export function decodeRelativeDelta(
  rawValue: number,
  mode: Extract<MidiInputMode, 'rel-twos-comp' | 'rel-binary-offset' | 'rel-sign-bit'>,
): number {
  if (mode === 'rel-twos-comp') {
    // 1..63 = +1..+63, 127..65 = -1..-63
    return rawValue <= 63 ? rawValue : rawValue - 128;
  }
  if (mode === 'rel-binary-offset') {
    // 64 = 0, 65..127 = +1..+63, 63..0 = -1..-64
    return rawValue - 64;
  }
  // rel-sign-bit: bit 6 (64) is direction sign: 1..63 = +1..+63, 65..127 = -1..-63
  return rawValue >= 64 ? -(rawValue - 64) : rawValue;
}

/**
 * Applies inversion, curve shaping (`linear` | `log` | `exp`), and output min..max range clamping.
 */
export function applyMidiTransform(norm: number, transform?: MidiMappingTransform): number {
  let v = Math.max(0, Math.min(1, norm));
  if (transform?.invert) {
    v = 1 - v;
  }
  if (transform?.curve === 'exp') {
    v = v * v;
  } else if (transform?.curve === 'log') {
    v = Math.sqrt(v);
  }
  const min = transform?.min ?? 0;
  const max = transform?.max ?? 1;
  return min + v * (max - min);
}

export class MidiEngine {
  readonly state = createSignal<MidiEngineState>({
    supported: typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function',
    connected: false,
    inputs: [],
    outputs: [],
    activeProfile: null,
    activeProfileSource: null,
    hasCommunityBase: false,
    learnTargetId: null,
    lastActivity: null,
    statusMessage: 'Web MIDI listo (conecta un controlador o usa el simulador virtual).',
  });

  private access: MIDIAccess | null = null;
  /** Stores latest MSB byte for 14-bit CC pairs keyed by `${channel}:${ccMsb}` */
  private readonly cc14MsbCache = new Map<string, number>();

  async initCatalog(): Promise<void> {
    await midiProfileStore.init();
    if (!this.state.value.activeProfile) {
      const def =
        midiProfileStore.getEffectiveById('generic-8knob-4fader') ??
        midiProfileStore.getEffectiveProfiles()[0];
      if (def) {
        this.state.update((prev) => ({
          ...prev,
          activeProfile: structuredClone(def.profile),
          activeProfileSource: def.source,
          hasCommunityBase: def.hasCommunityBase,
        }));
      }
    }
  }

  async connect(): Promise<boolean> {
    await this.initCatalog();
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') {
      this.state.update((prev) => ({
        ...prev,
        supported: false,
        statusMessage: 'Web MIDI API no soportada en este navegador (usa Chrome/Edge/Firefox).',
      }));
      return false;
    }

    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.access.onstatechange = () => this.refreshPorts();
      this.refreshPorts();
      return true;
    } catch (err) {
      this.state.update((prev) => ({
        ...prev,
        statusMessage: `Permiso Web MIDI rechazado: ${err instanceof Error ? err.message : String(err)}`,
      }));
      return false;
    }
  }

  selectProfileById(profileId: string): boolean {
    const resolved = midiProfileStore.getEffectiveById(profileId);
    if (!resolved) return false;
    this.state.update((prev) => ({
      ...prev,
      activeProfile: structuredClone(resolved.profile),
      activeProfileSource: resolved.source,
      hasCommunityBase: resolved.hasCommunityBase,
      statusMessage: `Perfil activo: ${resolved.profile.manufacturer} ${resolved.profile.model} [${resolved.source}].`,
    }));
    return true;
  }

  async restoreActiveProfileToBase(): Promise<boolean> {
    const cur = this.state.value.activeProfile;
    if (!cur) return false;
    const restored = await midiProfileStore.restoreCommunityBase(cur.id);
    if (!restored) return false;
    this.state.update((prev) => ({
      ...prev,
      activeProfile: restored,
      activeProfileSource: 'community',
      hasCommunityBase: true,
      statusMessage: `Perfil "${restored.model}" restaurado a la versión base comunitaria.`,
    }));
    return true;
  }

  startLearn(targetId: string): void {
    this.state.update((prev) => ({
      ...prev,
      learnTargetId: targetId,
      statusMessage: `MIDI LEARN activo: mueve un knob/fader o pulsa un pad para asignar -> ${targetId}`,
    }));
  }

  cancelLearn(): void {
    this.state.update((prev) => ({
      ...prev,
      learnTargetId: null,
      statusMessage: 'MIDI Learn desactivado.',
    }));
  }

  async updateActiveProfileMappings(updater: (mappings: MidiMappingRule[]) => MidiMappingRule[]): Promise<void> {
    const cur = this.state.value.activeProfile;
    if (!cur) return;
    const nextProfile: MidiProfile = {
      ...structuredClone(cur),
      mappings: updater(structuredClone(cur.mappings)),
    };
    const saved = await midiProfileStore.saveUserOverride(nextProfile);
    this.state.update((prev) => ({
      ...prev,
      activeProfile: saved,
      activeProfileSource: 'user-override',
      statusMessage: `Override guardado en Dexie para "${saved.model}" (${saved.mappings.length} mapeos).`,
    }));
  }

  /**
   * Simulates hot-plugging a cataloged device and injecting raw MIDI bytes
   * (useful for testing/demoing Plug & Play profiles and MIDI Learn without USB hardware).
   */
  simulateDeviceConnect(deviceName: string, manufacturer = ''): MidiProfile | null {
    const resolved = midiProfileStore.resolveForDevice(deviceName, manufacturer);
    if (!resolved) return null;
    this.state.update((prev) => ({
      ...prev,
      activeProfile: structuredClone(resolved.profile),
      activeProfileSource: resolved.source,
      hasCommunityBase: resolved.hasCommunityBase,
      statusMessage: `Autodetectado "${deviceName}" -> ${resolved.profile.manufacturer} ${resolved.profile.model} [${resolved.source}].`,
    }));
    return resolved.profile;
  }

  simulateMidiBytes(bytes: Uint8Array | number[], deviceName = 'Virtual MIDI'): void {
    const packet = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    this.handleIncomingBytes(packet, deviceName);
  }

  sendLedFeedback(rule: MidiMappingRule, isOn: boolean): void {
    if (!rule.ledFeedback?.enabled || !this.access) return;
    const fb = rule.ledFeedback;
    const ch = Math.max(1, Math.min(16, fb.channel ?? (typeof rule.input.channel === 'number' ? rule.input.channel : 1))) - 1;
    const num = fb.number ?? rule.input.number ?? 0;
    const val = isOn ? (fb.onValue ?? 127) : (fb.offValue ?? 0);
    const status = (fb.type ?? (rule.input.type === 'note' ? 'note' : 'cc')) === 'note' ? 0x90 | ch : 0xb0 | ch;

    for (const output of this.access.outputs.values()) {
      try {
        output.send([status, num & 0x7f, val & 0x7f]);
      } catch {
        // Ignore output send failures on disconnected ports
      }
    }
  }

  private refreshPorts(): void {
    if (!this.access) return;
    const inputs: Array<{ id: string; name: string; manufacturer: string }> = [];
    const outputs: Array<{ id: string; name: string }> = [];

    for (const input of this.access.inputs.values()) {
      const name = input.name ?? 'MIDI Input';
      const manufacturer = input.manufacturer ?? '';
      inputs.push({ id: input.id, name, manufacturer });
      input.onmidimessage = (ev: MIDIMessageEvent) => {
        if (ev.data) {
          this.handleIncomingBytes(ev.data, name);
        }
      };
    }

    for (const output of this.access.outputs.values()) {
      outputs.push({ id: output.id, name: output.name ?? 'MIDI Output' });
    }

    let autoProfile = this.state.value.activeProfile;
    let autoSource = this.state.value.activeProfileSource;
    let hasBase = this.state.value.hasCommunityBase;

    if (inputs.length > 0) {
      const resolved = midiProfileStore.resolveForDevice(inputs[0].name, inputs[0].manufacturer);
      if (resolved) {
        autoProfile = structuredClone(resolved.profile);
        autoSource = resolved.source;
        hasBase = resolved.hasCommunityBase;
      }
    }

    this.state.update((prev) => ({
      ...prev,
      connected: true,
      inputs,
      outputs,
      activeProfile: autoProfile,
      activeProfileSource: autoSource,
      hasCommunityBase: hasBase,
      statusMessage: inputs.length
        ? `Web MIDI activo (${inputs.length} entrada(s)) — ${inputs[0].name}`
        : 'Web MIDI conectado. Esperando controlador USB/BLE MIDI...',
    }));
  }

  private handleIncomingBytes(data: Uint8Array, deviceName: string): void {
    const parsed = parseMidiPacket(data);
    if (parsed.type === 'other') return;

    const learnTarget = this.state.value.learnTargetId;
    if (learnTarget) {
      // Ignore noteoff during MIDI Learn
      if (parsed.type === 'noteoff') return;
      void this.captureLearnMapping(learnTarget, parsed, deviceName);
      return;
    }

    const profile = this.state.value.activeProfile;
    if (!profile) return;

    let matchedTargetId: string | undefined;

    for (const rule of profile.mappings) {
      if (rule.input.channel !== 'any' && rule.input.channel !== parsed.channel) continue;

      if (rule.input.type === 'cc14' && parsed.type === 'cc') {
        const msbNum = rule.input.number ?? 0;
        const lsbNum = rule.input.ccLsb ?? msbNum + 32;
        const cacheKey = `${parsed.channel}:${msbNum}`;
        if (parsed.number === msbNum) {
          this.cc14MsbCache.set(cacheKey, parsed.value);
          // Also apply coarse immediately for snappy response
          const norm = applyMidiTransform(parsed.value / 127, rule.transform);
          midiTargetRegistry.get(rule.targetId)?.apply(norm, parsed.value > 0);
          matchedTargetId = rule.targetId;
        } else if (parsed.number === lsbNum) {
          const msb = this.cc14MsbCache.get(cacheKey) ?? 0;
          const val14 = (msb << 7) | parsed.value;
          const norm = applyMidiTransform(val14 / 16383, rule.transform);
          midiTargetRegistry.get(rule.targetId)?.apply(norm, val14 > 0);
          matchedTargetId = rule.targetId;
        }
        continue;
      }

      if (rule.input.type === 'cc' && parsed.type === 'cc' && rule.input.number === parsed.number) {
        const target = midiTargetRegistry.get(rule.targetId);
        if (!target) continue;
        const mode = rule.input.mode ?? 'absolute';

        if (mode === 'rel-twos-comp' || mode === 'rel-binary-offset' || mode === 'rel-sign-bit') {
          const deltaSteps = decodeRelativeDelta(parsed.value, mode);
          const sens = rule.input.sensitivity ?? 0.015;
          const base = target.getNormalized?.() ?? 0.5;
          const next = Math.max(0, Math.min(1, base + deltaSteps * sens));
          target.apply(applyMidiTransform(next, rule.transform), true);
        } else if (mode === 'toggle') {
          if (parsed.value >= 64) {
            target.apply(1, true);
            this.sendLedFeedback(rule, true);
          }
        } else if (mode === 'momentary') {
          const pressed = parsed.value >= 64;
          target.apply(pressed ? 1 : 0, pressed);
          this.sendLedFeedback(rule, pressed);
        } else {
          const norm = applyMidiTransform(parsed.value / 127, rule.transform);
          target.apply(norm, parsed.value > 0);
        }
        matchedTargetId = rule.targetId;
        continue;
      }

      if (
        rule.input.type === 'note' &&
        (parsed.type === 'noteon' || parsed.type === 'noteoff') &&
        rule.input.number === parsed.number
      ) {
        const target = midiTargetRegistry.get(rule.targetId);
        if (!target) continue;
        const mode = rule.input.mode ?? (target.kind === 'momentary' ? 'momentary' : 'toggle');

        if (mode === 'momentary') {
          const pressed = parsed.type === 'noteon';
          target.apply(pressed ? parsed.value / 127 : 0, pressed);
          this.sendLedFeedback(rule, pressed);
        } else if (parsed.type === 'noteon') {
          target.apply(parsed.value / 127, true);
          this.sendLedFeedback(rule, true);
        }
        matchedTargetId = rule.targetId;
        continue;
      }

      if (rule.input.type === 'pitchbend' && parsed.type === 'pitchbend') {
        const target = midiTargetRegistry.get(rule.targetId);
        if (!target) continue;
        const norm = applyMidiTransform(parsed.value / 16383, rule.transform);
        target.apply(norm, true);
        matchedTargetId = rule.targetId;
      }
    }

    // Fallback to Scale-Quantized Note Input if no pad mapping consumed the Note On
    if (
      !matchedTargetId &&
      parsed.type === 'noteon' &&
      profile.noteInput?.enabled &&
      (profile.noteInput.channel === undefined ||
        profile.noteInput.channel === 'any' ||
        profile.noteInput.channel === parsed.channel)
    ) {
      const snapped = triggerLiveMidiNoteAudition(
        parsed.number,
        parsed.value / 127,
        profile.noteInput.quantizeToKey !== false,
      );
      matchedTargetId = `note-in:${snapped}`;
    }

    const summary =
      parsed.type === 'cc'
        ? `CH ${parsed.channel} · CC ${parsed.number} = ${parsed.value}`
        : parsed.type === 'pitchbend'
          ? `CH ${parsed.channel} · PITCHBEND = ${parsed.value}`
          : `CH ${parsed.channel} · ${parsed.type.toUpperCase()} #${parsed.number} (vel ${parsed.value})`;

    this.state.update((prev) => ({
      ...prev,
      lastActivity: {
        timestamp: Date.now(),
        deviceName,
        summary,
        targetId: matchedTargetId,
      },
    }));
  }

  private async captureLearnMapping(
    targetId: string,
    parsed: ParsedMidiMessage,
    deviceName: string,
  ): Promise<void> {
    const targetSpec = midiTargetRegistry.get(targetId);
    const inputType =
      parsed.type === 'cc' ? 'cc' : parsed.type === 'pitchbend' ? 'pitchbend' : 'note';
    const mode: MidiInputMode =
      inputType === 'note'
        ? targetSpec?.kind === 'momentary'
          ? 'momentary'
          : 'toggle'
        : 'absolute';

    const newRule: MidiMappingRule = {
      id: `learn-${targetId.replace(/[^a-z0-9]+/gi, '-')}-${Date.now() % 10000}`,
      label: `${inputType.toUpperCase()}${inputType !== 'pitchbend' ? ` ${parsed.number}` : ''} -> ${targetSpec?.label ?? targetId}`,
      input: {
        type: inputType,
        channel: parsed.channel,
        ...(inputType !== 'pitchbend' ? { number: parsed.number } : {}),
        mode,
      },
      targetId,
      transform: { min: 0, max: 1, curve: 'linear', invert: false },
    };

    await this.updateActiveProfileMappings((existing) => [
      ...existing.filter((m) => m.targetId !== targetId),
      newRule,
    ]);

    this.state.update((prev) => ({
      ...prev,
      learnTargetId: null,
      lastActivity: {
        timestamp: Date.now(),
        deviceName,
        summary: `LEARNED: ${newRule.label}`,
        targetId,
      },
      statusMessage: `MIDI Learn asignado: ${newRule.label} (guardado como override en Dexie).`,
    }));
  }
}

export const midiEngine = new MidiEngine();
