import { inspectStemBindings, parseStems, type ParsedStem } from './stemParser.ts';
import type { KnobId } from '../state/controlBus.ts';
import type { AiAction } from '../ai/types.ts';

export interface MinimapLineSpec {
  line: number;
  indentRatio: number;
  lengthRatio: number;
  color: string;
}

/**
 * Splices an AI-generated or mutated labeled block cleanly into the session code
 * without disturbing unrelated tracks.
 */
export function applyBlockToCode(
  existingCode: string,
  blockCode: string,
  label: string,
  action: AiAction,
): string {
  const cleanBlock = blockCode.trim();
  const stems = parseStems(existingCode);
  const normalizedTarget = label.startsWith('$') ? label : `$${label}`;
  const match = stems.find((s) => s.id === normalizedTarget);

  if (match && (action === 'mutate' || action === 'generate')) {
    const lines = existingCode.split('\n');
    const before = lines.slice(0, match.lineStart - 1);
    const after = lines.slice(match.lineEnd);
    return [...before, cleanBlock, ...after].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  return existingCode.trim() ? `${existingCode.trim()}\n\n${cleanBlock}` : cleanBlock;
}

/**
 * Pure helper mapping every source line to normalized minimap geometry and stem color.
 */
export function computeMinimapLines(
  code: string,
  stems: readonly Pick<ParsedStem, 'lineStart' | 'lineEnd' | 'color'>[],
): MinimapLineSpec[] {
  const rawLines = code.split('\n');
  const maxCols = 64;
  const result: MinimapLineSpec[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const lineNum = i + 1;
    const raw = rawLines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      result.push({ line: lineNum, indentRatio: 0, lengthRatio: 0, color: '#334155' });
      continue;
    }

    const leadingSpaces = raw.length - raw.trimStart().length;
    const indentRatio = Math.min(0.5, leadingSpaces / maxCols);
    const lengthRatio = Math.min(1, Math.max(0.08, trimmed.length / maxCols));

    let color = '#64748b';
    if (trimmed.startsWith('//')) {
      color = '#475569';
    } else {
      const owner = stems.find((s) => lineNum >= s.lineStart && lineNum <= s.lineEnd);
      if (owner) {
        color = owner.color;
      }
    }

    result.push({ line: lineNum, indentRatio, lengthRatio, color });
  }

  return result;
}

export function formatParamNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const abs = Math.abs(val);
  if (abs >= 100) return String(Math.round(val));
  if (abs >= 10) return String(Number(val.toFixed(1)));
  return String(Number(val.toFixed(3)));
}

export interface UpsertKnobResult {
  code: string;
  injectedNewBinding: boolean;
  boundMacroId?: KnobId;
}

/**
 * Surgically binds a stem parameter to `knob("<key>", <val>)` via AST offsets without touching
 * other stems, or preserves an existing `k1..k8` macro binding.
 */
export function upsertStemKnobBinding(
  code: string,
  stemId: string,
  methodName: string,
  knobKey: string,
  value: number,
): UpsertKnobResult {
  const normalizedId = stemId.startsWith('$') ? stemId : `$${stemId}`;
  const stem = parseStems(code).find((s) => s.id === normalizedId);
  if (!stem) {
    return { code, injectedNewBinding: false };
  }

  const binding = inspectStemBindings(code, normalizedId).get(methodName);
  if (binding?.kind === 'macro') {
    return { code, injectedNewBinding: false, boundMacroId: binding.macroId };
  }

  const formattedVal = formatParamNumber(value);

  if (binding?.kind === 'knob') {
    const replacement = `knob("${binding.knobKey}", ${formattedVal})`;
    const nextCode = code.slice(0, binding.argStart) + replacement + code.slice(binding.argEnd);
    return { code: nextCode, injectedNewBinding: false };
  }

  const replacement = `knob("${knobKey}", ${formattedVal})`;
  if (binding) {
    const nextCode = code.slice(0, binding.argStart) + replacement + code.slice(binding.argEnd);
    return { code: nextCode, injectedNewBinding: true };
  }

  const insertion = `\n  .${methodName}(${replacement})`;
  const nextCode = code.slice(0, stem.exprEnd) + insertion + code.slice(stem.exprEnd);
  return { code: nextCode, injectedNewBinding: true };
}
