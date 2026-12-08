import { parseStems } from './stemParser.ts';
import type { AiAction } from '../ai/types.ts';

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
