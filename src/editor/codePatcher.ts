import { parseStems, type ParsedStem } from './stemParser.ts';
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
