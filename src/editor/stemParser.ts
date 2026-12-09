import { parse, type Node } from 'acorn';
import { STEM_PALETTE, type StemMeta } from '../state/appStore.ts';
import type { KnobId } from '../state/controlBus.ts';

interface AcornNode extends Node {
  type: string;
  name?: string;
  value?: unknown;
  operator?: string;
  argument?: AcornNode;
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
  usedMacros: KnobId[];
}

export type StemParamBinding =
  | { kind: 'macro'; macroId: KnobId; argStart: number; argEnd: number }
  | { kind: 'knob'; knobKey: string; fallbackValue: number; argStart: number; argEnd: number }
  | { kind: 'literal'; literalValue: number; argStart: number; argEnd: number }
  | { kind: 'expression'; rawText: string; argStart: number; argEnd: number };

function collectChainMethods(node: AcornNode | undefined, acc: Set<string>): void {
  if (!node) return;
  if (node.type === 'CallExpression') {
    if (node.callee?.type === 'MemberExpression' && node.callee.property?.name) {
      acc.add(node.callee.property.name);
      collectChainMethods(node.callee.object, acc);
    } else if (node.callee?.type === 'Identifier' && node.callee.name) {
      acc.add(node.callee.name);
    }
  }
}

function collectUsedMacros(node: unknown, acc: Set<KnobId>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectUsedMacros(item, acc);
    return;
  }
  const n = node as AcornNode;
  if (n.type === 'Identifier' && typeof n.name === 'string' && /^k[1-8]$/.test(n.name)) {
    acc.add(n.name as KnobId);
  }
  for (const key of Object.keys(n)) {
    if (key === 'loc' || key === 'start' || key === 'end') continue;
    collectUsedMacros((n as unknown as Record<string, unknown>)[key], acc);
  }
}

function extractNumericLiteral(node: AcornNode | undefined): number | null {
  if (!node) return null;
  if (node.type === 'Literal' && typeof node.value === 'number' && Number.isFinite(node.value)) {
    return node.value;
  }
  if (
    node.type === 'UnaryExpression' &&
    node.operator === '-' &&
    node.argument?.type === 'Literal' &&
    typeof node.argument.value === 'number' &&
    Number.isFinite(node.argument.value)
  ) {
    return -node.argument.value;
  }
  return null;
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
    const macros = new Set<KnobId>();
    collectChainMethods(expr, methods);
    collectUsedMacros(expr, macros);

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
      usedMacros: Array.from(macros),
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

/**
 * Inspects a single labeled stem's method chain and classifies each parameter's current argument
 * (`k1..k8` macro, `knob(key, fallback)`, numeric literal, or arbitrary expression).
 */
export function inspectStemBindings(code: string, stemId: string): Map<string, StemParamBinding> {
  const result = new Map<string, StemParamBinding>();
  let ast: AcornNode;
  try {
    ast = parse(code, { ecmaVersion: 2022, allowAwaitOutsideFunction: true }) as unknown as AcornNode;
  } catch {
    return result;
  }

  const normalizedTarget = stemId.startsWith('$') ? stemId : `$${stemId}`;
  const body = Array.isArray(ast.body) ? ast.body : [];
  let anonymousCount = 0;

  for (const stmt of body) {
    if (stmt.type !== 'LabeledStatement' || !stmt.label) continue;
    const rawLabel = stmt.label.name;
    const cleanLabel = rawLabel.replace(/^_+|_+$/g, '') || '$';
    const id = cleanLabel === '$' ? `$${++anonymousCount}` : cleanLabel;
    if (id !== normalizedTarget) continue;

    const exprStmt = stmt.body as AcornNode | undefined;
    let cursor = exprStmt?.type === 'ExpressionStatement' ? exprStmt.expression : undefined;

    while (cursor && cursor.type === 'CallExpression') {
      if (cursor.callee?.type === 'MemberExpression' && cursor.callee.property?.name) {
        const methodName = cursor.callee.property.name;
        const arg0 = cursor.arguments?.[0];
        if (arg0 && !result.has(methodName)) {
          if (arg0.type === 'Identifier' && typeof arg0.name === 'string' && /^k[1-8]$/.test(arg0.name)) {
            result.set(methodName, {
              kind: 'macro',
              macroId: arg0.name as KnobId,
              argStart: arg0.start,
              argEnd: arg0.end,
            });
          } else if (
            arg0.type === 'CallExpression' &&
            arg0.callee?.type === 'Identifier' &&
            arg0.callee.name === 'knob' &&
            arg0.arguments?.[0]?.type === 'Literal' &&
            typeof arg0.arguments[0].value === 'string'
          ) {
            result.set(methodName, {
              kind: 'knob',
              knobKey: arg0.arguments[0].value,
              fallbackValue: extractNumericLiteral(arg0.arguments[1]) ?? 0.5,
              argStart: arg0.start,
              argEnd: arg0.end,
            });
          } else {
            const num = extractNumericLiteral(arg0);
            if (num !== null) {
              result.set(methodName, {
                kind: 'literal',
                literalValue: num,
                argStart: arg0.start,
                argEnd: arg0.end,
              });
            } else {
              result.set(methodName, {
                kind: 'expression',
                rawText: code.slice(arg0.start, arg0.end),
                argStart: arg0.start,
                argEnd: arg0.end,
              });
            }
          }
        }
        cursor = cursor.callee.object;
      } else {
        break;
      }
    }
    break;
  }

  return result;
}

/**
 * Extracts the primary sound/synth identifier from `.s("...")` or `s("...")` on a labeled stem.
 * Used by the Zone 3 Rack to auto-bind custom DSP synth plugin parameters when focused.
 */
export function extractStemSoundName(code: string, stemId: string): string | null {
  const bindings = inspectStemBindings(code, stemId);
  const sBinding = bindings.get('s') ?? bindings.get('sound');
  if (sBinding && sBinding.kind === 'expression') {
    const cleaned = sBinding.rawText.trim().replace(/^['"`]|['"`]$/g, '').trim();
    const firstToken = cleaned.split(/[\s,[\]<>:*~]+/).filter(Boolean)[0];
    if (firstToken) return firstToken.toLowerCase();
  }
  return null;
}
