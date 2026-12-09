export type MidiInputType = 'cc' | 'cc14' | 'note' | 'pitchbend';
export type MidiInputMode =
  | 'absolute'
  | 'rel-twos-comp'
  | 'rel-binary-offset'
  | 'rel-sign-bit'
  | 'toggle'
  | 'momentary';
export type MidiCurveType = 'linear' | 'log' | 'exp';
export type MidiChannelMatcher = 'any' | number;

export interface MidiMappingInput {
  type: MidiInputType;
  channel: MidiChannelMatcher;
  number?: number;
  ccLsb?: number;
  mode?: MidiInputMode;
  sensitivity?: number;
}

export interface MidiMappingTransform {
  min?: number;
  max?: number;
  curve?: MidiCurveType;
  invert?: boolean;
}

export interface MidiLedFeedbackSpec {
  enabled: boolean;
  type?: 'cc' | 'note';
  channel?: number;
  number?: number;
  onValue?: number;
  offValue?: number;
}

export interface MidiMappingRule {
  id: string;
  label: string;
  input: MidiMappingInput;
  targetId: string;
  transform?: MidiMappingTransform;
  ledFeedback?: MidiLedFeedbackSpec;
}

export interface MidiProfileMatchers {
  deviceNamePatterns: string[];
  manufacturerPatterns?: string[];
}

export interface MidiProfile {
  schemaVersion: 1;
  id: string;
  manufacturer: string;
  model: string;
  author?: string;
  version: string;
  notes?: string;
  matchers: MidiProfileMatchers;
  noteInput?: {
    enabled: boolean;
    channel?: MidiChannelMatcher;
    quantizeToKey?: boolean;
  };
  mappings: MidiMappingRule[];
}

export interface MidiProfileValidationResult {
  valid: boolean;
  errors: string[];
  profile?: MidiProfile;
}

const VALID_INPUT_TYPES = new Set<MidiInputType>(['cc', 'cc14', 'note', 'pitchbend']);
const VALID_MODES = new Set<MidiInputMode>([
  'absolute',
  'rel-twos-comp',
  'rel-binary-offset',
  'rel-sign-bit',
  'toggle',
  'momentary',
]);
const VALID_CURVES = new Set<MidiCurveType>(['linear', 'log', 'exp']);

function isValidChannel(ch: unknown): ch is MidiChannelMatcher {
  return (
    ch === 'any' ||
    (typeof ch === 'number' && Number.isInteger(ch) && ch >= 1 && ch <= 16)
  );
}

/**
 * Validates any parsed JSON payload against `schemas/midi-profile.schema.json` (v1).
 */
export function validateMidiProfile(candidate: unknown): MidiProfileValidationResult {
  const errors: string[] = [];
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return { valid: false, errors: ['El perfil MIDI debe ser un objeto JSON válido.'] };
  }

  const obj = candidate as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    errors.push('schemaVersion debe ser exactamente 1.');
  }
  if (typeof obj.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,63}$/.test(obj.id)) {
    errors.push('id debe ser un identificador lowercase válido (ej. "m-vave-smk-25").');
  }
  if (typeof obj.manufacturer !== 'string' || !obj.manufacturer.trim()) {
    errors.push('manufacturer es obligatorio.');
  }
  if (typeof obj.model !== 'string' || !obj.model.trim()) {
    errors.push('model es obligatorio.');
  }
  if (typeof obj.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(obj.version)) {
    errors.push('version debe seguir semver (ej. "1.0.0").');
  }

  const matchers = obj.matchers as Record<string, unknown> | undefined;
  if (
    !matchers ||
    typeof matchers !== 'object' ||
    !Array.isArray(matchers.deviceNamePatterns) ||
    matchers.deviceNamePatterns.length === 0 ||
    !matchers.deviceNamePatterns.every((p) => typeof p === 'string' && p.trim().length > 0)
  ) {
    errors.push('matchers.deviceNamePatterns debe contener al menos 1 patrón de nombre de dispositivo.');
  }

  if (!Array.isArray(obj.mappings)) {
    errors.push('mappings debe ser un array de reglas MIDI.');
  } else {
    obj.mappings.forEach((m, idx) => {
      if (!m || typeof m !== 'object') {
        errors.push(`mappings[${idx}] debe ser un objeto.`);
        return;
      }
      const rule = m as Record<string, unknown>;
      if (typeof rule.id !== 'string' || !rule.id.trim()) {
        errors.push(`mappings[${idx}].id es obligatorio.`);
      }
      if (typeof rule.label !== 'string' || !rule.label.trim()) {
        errors.push(`mappings[${idx}].label es obligatorio.`);
      }
      if (typeof rule.targetId !== 'string' || rule.targetId.trim().length < 2) {
        errors.push(`mappings[${idx}].targetId es obligatorio.`);
      }

      const inp = rule.input as Record<string, unknown> | undefined;
      if (!inp || typeof inp !== 'object') {
        errors.push(`mappings[${idx}].input es obligatorio.`);
      } else {
        if (!VALID_INPUT_TYPES.has(inp.type as MidiInputType)) {
          errors.push(`mappings[${idx}].input.type inválido (${String(inp.type)}).`);
        }
        if (!isValidChannel(inp.channel)) {
          errors.push(`mappings[${idx}].input.channel debe ser "any" o entero 1..16.`);
        }
        if (inp.type !== 'pitchbend') {
          if (
            typeof inp.number !== 'number' ||
            !Number.isInteger(inp.number) ||
            inp.number < 0 ||
            inp.number > 127
          ) {
            errors.push(`mappings[${idx}].input.number debe ser entero 0..127.`);
          }
        }
        if (inp.mode !== undefined && !VALID_MODES.has(inp.mode as MidiInputMode)) {
          errors.push(`mappings[${idx}].input.mode inválido (${String(inp.mode)}).`);
        }
      }

      if (rule.transform !== undefined) {
        const tr = rule.transform as Record<string, unknown>;
        if (!tr || typeof tr !== 'object') {
          errors.push(`mappings[${idx}].transform debe ser un objeto.`);
        } else {
          if (tr.curve !== undefined && !VALID_CURVES.has(tr.curve as MidiCurveType)) {
            errors.push(`mappings[${idx}].transform.curve inválido.`);
          }
          if (tr.min !== undefined && (typeof tr.min !== 'number' || tr.min < 0 || tr.min > 1)) {
            errors.push(`mappings[${idx}].transform.min debe estar entre 0 y 1.`);
          }
          if (tr.max !== undefined && (typeof tr.max !== 'number' || tr.max < 0 || tr.max > 1)) {
            errors.push(`mappings[${idx}].transform.max debe estar entre 0 y 1.`);
          }
        }
      }
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    profile: candidate as MidiProfile,
  };
}

/**
 * Auto-detects the best matching profile for a connected Web MIDI device name/manufacturer.
 * Prefers specific device matchers over catch-all generic profiles.
 */
export function matchDeviceToProfile(
  deviceName: string,
  manufacturer: string | undefined,
  profiles: readonly MidiProfile[],
): MidiProfile | null {
  const cleanName = deviceName.trim();
  const cleanMfg = (manufacturer ?? '').trim();

  let fallbackGeneric: MidiProfile | null = null;

  for (const profile of profiles) {
    const patterns = profile.matchers.deviceNamePatterns;
    const isCatchAll = patterns.some((p) => p === '*' || p === '.*');
    if (isCatchAll) {
      if (!fallbackGeneric) fallbackGeneric = profile;
      continue;
    }

    const nameMatched = patterns.some((pat) => {
      try {
        return new RegExp(pat, 'i').test(cleanName);
      } catch {
        return cleanName.toLowerCase().includes(pat.toLowerCase());
      }
    });

    if (!nameMatched) continue;

    if (profile.matchers.manufacturerPatterns?.length && cleanMfg) {
      const mfgMatched = profile.matchers.manufacturerPatterns.some((pat) => {
        try {
          return new RegExp(pat, 'i').test(cleanMfg);
        } catch {
          return cleanMfg.toLowerCase().includes(pat.toLowerCase());
        }
      });
      if (!mfgMatched) continue;
    }

    return profile;
  }

  return fallbackGeneric;
}
