import { parse, type Node } from 'acorn';
import { STEM_PALETTE, type StemMeta } from '../state/appStore.ts';

interface AcornNode extends Node {
  type: string;
  body?: AcornNode[] | AcornNode;
  label?: { name: string };
  expression?: AcornNode;
  callee?: AcornNode;
  object?: AcornNode;
  property?: { name: string };
  arguments?: AcornNode[];
  loc?: {
    start: { line: number; column: number };
    end: { line: number; column: number };
  };
}

export interface ParsedStem extends StemMeta {
  exprStart: number;
  exprEnd: number;
  hasExplicitOrbit: boolean;
  detectedMethods: string[];
}

function collectChainMethods(node: AcornNode | undefined, acc: Set<string>): void {
  if (!node) return;
  if (node.type === 'CallExpression') {
    if (node.callee?.type === 'MemberExpression' && node.callee.property?.name) {
      acc.add(node.callee.property.name);
      collectChainMethods(node.callee.object, acc);
    } else if (node.callee?.type === 'Identifier' && (node.callee as unknown as { name?: string }).name) {
      acc.add((node.callee as unknown as { name: string }).name);
    }
  }
}

/**
 * Parses top-level labeled Strudel tracks ($kick:, $bass:, _$perc:, etc.) using Acorn AST.
 * Preserves existing mute/solo/gain state when re-parsing updated code.
 */
export function parseStems(code: string, previous: readonly StemMeta[] = []): ParsedStem[] {
  let ast: AcornNode;
  try {
    ast = parse(code, {
      ecmaVersion: 2022,
      allowAwaitOutsideFunction: true,
      locations: true,
    }) as unknown as AcornNode;
  } catch {
    return [];
  }

  const prevById = new Map(previous.map((s) => [s.id, s]));
  const body = Array.isArray(ast.body) ? ast.body : [];
  const stems: ParsedStem[] = [];
  let anonymousCount = 0;

  for (const stmt of body) {
    if (stmt.type !== 'LabeledStatement' || !stmt.label) continue;
    const rawLabel = stmt.label.name;
    const isMutedInCode = rawLabel.startsWith('_') || rawLabel.endsWith('_');
    const cleanLabel = rawLabel.replace(/^_+|_+$/g, '') || '$';
    const id = cleanLabel === '$' ? `$${++anonymousCount}` : cleanLabel;

    const exprStmt = stmt.body as AcornNode | undefined;
    const expr = exprStmt?.type === 'ExpressionStatement' ? exprStmt.expression : undefined;
    if (!expr) continue;

    const methods = new Set<string>();
    collectChainMethods(expr, methods);

    const orbit = stems.length + 1;
    const prev = prevById.get(id);

    stems.push({
      id,
      label: id.replace(/^\$/, '').toUpperCase(),
      orbit,
      color: prev?.color ?? STEM_PALETTE[(orbit - 1) % STEM_PALETTE.length],
      muted: isMutedInCode || (prev?.muted ?? false),
      solo: prev?.solo ?? false,
      gain: prev?.gain ?? 0.85,
      lineStart: stmt.loc?.start.line ?? 1,
      lineEnd: stmt.loc?.end.line ?? 1,
      stmtStart: stmt.start,
      stmtEnd: stmt.end,
      exprStart: expr.start,
      exprEnd: expr.end,
      hasExplicitOrbit: methods.has('orbit'),
      detectedMethods: Array.from(methods),
    });
  }

  return stems;
}

/**
 * Transparently injects `.orbit(N)` onto each labeled stem expression that does not declare one.
 * Keeps the user's editor text clean while guaranteeing isolated Web Audio channels per stem.
 */
export function injectOrbitsIntoCode(code: string, stems: readonly ParsedStem[]): string {
  const toInject = stems
    .filter((s) => !s.hasExplicitOrbit)
    .sort((a, b) => b.exprEnd - a.exprEnd);

  let transformed = code;
  for (const stem of toInject) {
    transformed =
      transformed.slice(0, stem.exprEnd) +
      `.orbit(${stem.orbit})` +
      transformed.slice(stem.exprEnd);
  }
  return transformed;
}

/**
 * Returns the stem containing the cursor character offset, or the closest stem if on whitespace.
 */
export function findStemAtOffset(stems: readonly StemMeta[], offset: number): StemMeta | null {
  if (!stems.length) return null;

  for (const stem of stems) {
    if (offset >= stem.stmtStart && offset <= stem.stmtEnd) {
      return stem;
    }
  }

  let nearest: StemMeta = stems[0];
  let bestDist = Infinity;
  for (const stem of stems) {
    const dist =
      offset < stem.stmtStart ? stem.stmtStart - offset : offset > stem.stmtEnd ? offset - stem.stmtEnd : 0;
    if (dist < bestDist) {
      bestDist = dist;
      nearest = stem;
    }
  }
  return nearest;
}
