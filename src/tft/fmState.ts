import { parse, type Node } from 'acorn';
import { registerControl } from '@strudel/core';
import { controlBus } from '../state/controlBus.ts';
import { inspectStemBindings, parseStems, type StemParamBinding } from '../editor/stemParser.ts';
import { applyBlockToCode, formatStrudelBlock, upsertStemKnobBinding } from '../editor/codePatcher.ts';
import type { FmAlgorithmId, FmOperatorSnapshot, FmRoutingEdge } from '../plugins/pluginTypes.ts';

/**
 * Registers all non-serial 4-operator FM matrix controls (`fmi20`/`fm20`, `fmi30`/`fm30`,
 * `fmi40`/`fm40`, `fmi42`/`fm42`, etc.) supported by Superdough's `applyFM`.
 */
export function createFmMatrixControlScope(): Record<string, unknown> {
  const scope: Record<string, unknown> = {};
  for (let i = 1; i <= 4; i++) {
    for (let j = 0; j <= 4; j++) {
      if (i === j + 1) continue; // Serial fm/fm2/fm3/fm4 already registered by @strudel/core
      Object.assign(scope, registerControl(`fmi${i}${j}`, `fm${i}${j}`));
    }
  }
  return scope;
}

export const FM_ALGORITHM_ORDER: readonly FmAlgorithmId[] = [
  'cascade',
  'dual-stack',
  'branch',
  'parallel',
] as const;

export const FM_ALGORITHM_LABELS: Record<FmAlgorithmId, string> = {
  cascade: 'ALG 1 · CASCADE (4→3→2→1)',
  'dual-stack': 'ALG 2 · DUAL (2→1 + 4→3)',
  branch: 'ALG 3 · BRANCH (4+3→2→1)',
  parallel: 'ALG 4 · PARALLEL (1+2+3+4)',
};

const ROUTING_METHODS_TO_STRIP = new Set([
  'fm2',
  'fmi2',
  'fm3',
  'fmi3',
  'fm4',
  'fmi4',
  'fm20',
  'fmi20',
  'fm30',
  'fmi30',
  'fm40',
  'fmi40',
  'fm42',
  'fmi42',
  'fm31',
  'fmi31',
  'fm41',
  'fmi41',
]);

function resolveBindingValue(
  bindings: Map<string, StemParamBinding>,
  names: readonly string[],
  fallback: number,
): { value: number; present: boolean } {
  for (const name of names) {
    const b = bindings.get(name);
    if (!b) continue;
    if (b.kind === 'macro') {
      return { value: controlBus.getScaled(b.macroId, fallback), present: true };
    }
    if (b.kind === 'knob') {
      return { value: controlBus.getScaled(b.knobKey, b.fallbackValue), present: true };
    }
    if (b.kind === 'literal') {
      return { value: b.literalValue, present: true };
    }
    return { value: fallback, present: true };
  }
  return { value: fallback, present: false };
}

export function getFmOperatorMethodName(
  algoId: FmAlgorithmId,
  opId: 1 | 2 | 3 | 4,
  param: 'ratio' | 'index',
): string {
  if (param === 'ratio') {
    return opId === 1 ? 'fmh' : `fmh${opId}`;
  }
  if (opId === 1) return 'fm';
  if (opId === 2) return algoId === 'parallel' ? 'fm20' : 'fm2';
  if (opId === 3) return algoId === 'parallel' || algoId === 'dual-stack' ? 'fm30' : 'fm3';
  return algoId === 'parallel' ? 'fm40' : algoId === 'branch' ? 'fm42' : 'fm4';
}

export function extractStemFmSnapshot(
  code: string,
  stemId: string | null,
): {
  algorithmId: FmAlgorithmId;
  algorithmLabel: string;
  operators: FmOperatorSnapshot[];
  edges: FmRoutingEdge[];
} {
  const bindings = stemId ? inspectStemBindings(code, stemId) : new Map<string, StemParamBinding>();

  const has20 = bindings.has('fm20') || bindings.has('fmi20');
  const has30 = bindings.has('fm30') || bindings.has('fmi30');
  const has40 = bindings.has('fm40') || bindings.has('fmi40');
  const has42 = bindings.has('fm42') || bindings.has('fmi42');

  let algorithmId: FmAlgorithmId = 'cascade';
  if (has20 && has30 && has40) {
    algorithmId = 'parallel';
  } else if (has42) {
    algorithmId = 'branch';
  } else if (has30) {
    algorithmId = 'dual-stack';
  }

  const op1Idx = resolveBindingValue(bindings, ['fm', 'fm1', 'fmi', 'fmi1'], 0);
  const op2Idx = has20
    ? resolveBindingValue(bindings, ['fm20', 'fmi20'], 0)
    : resolveBindingValue(bindings, ['fm2', 'fmi2'], 0);
  const op3Idx = has30
    ? resolveBindingValue(bindings, ['fm30', 'fmi30'], 0)
    : resolveBindingValue(bindings, ['fm3', 'fmi3'], 0);
  const op4Idx = has40
    ? resolveBindingValue(bindings, ['fm40', 'fmi40'], 0)
    : has42
      ? resolveBindingValue(bindings, ['fm42', 'fmi42'], 0)
      : resolveBindingValue(bindings, ['fm4', 'fmi4'], 0);

  const op1Ratio = resolveBindingValue(bindings, ['fmh', 'fmh1'], 1);
  const op2Ratio = resolveBindingValue(bindings, ['fmh2'], 2);
  const op3Ratio = resolveBindingValue(bindings, ['fmh3'], 3);
  const op4Ratio = resolveBindingValue(bindings, ['fmh4'], 4);

  const op1Dec = resolveBindingValue(bindings, ['fmdecay', 'fmdecay1', 'fmdec'], 0.25);
  const op2Dec = resolveBindingValue(bindings, ['fmdecay2', 'fmdec2'], 0.2);
  const op3Dec = resolveBindingValue(bindings, ['fmdecay3', 'fmdec3'], 0.2);
  const op4Dec = resolveBindingValue(bindings, ['fmdecay4', 'fmdec4'], 0.18);

  const operators: FmOperatorSnapshot[] = [
    { id: 1, ratio: op1Ratio.value, index: op1Idx.value, decay: op1Dec.value, active: op1Idx.value > 0.01 },
    { id: 2, ratio: op2Ratio.value, index: op2Idx.value, decay: op2Dec.value, active: op2Idx.value > 0.01 },
    { id: 3, ratio: op3Ratio.value, index: op3Idx.value, decay: op3Dec.value, active: op3Idx.value > 0.01 },
    { id: 4, ratio: op4Ratio.value, index: op4Idx.value, decay: op4Dec.value, active: op4Idx.value > 0.01 },
  ];

  let edges: FmRoutingEdge[];
  if (algorithmId === 'parallel') {
    edges = [
      { fromOp: 1, toOp: 0, amount: op1Idx.value },
      { fromOp: 2, toOp: 0, amount: op2Idx.value },
      { fromOp: 3, toOp: 0, amount: op3Idx.value },
      { fromOp: 4, toOp: 0, amount: op4Idx.value },
    ];
  } else if (algorithmId === 'dual-stack') {
    edges = [
      { fromOp: 2, toOp: 1, amount: op2Idx.value },
      { fromOp: 1, toOp: 0, amount: op1Idx.value },
      { fromOp: 4, toOp: 3, amount: op4Idx.value },
      { fromOp: 3, toOp: 0, amount: op3Idx.value },
    ];
  } else if (algorithmId === 'branch') {
    edges = [
      { fromOp: 4, toOp: 2, amount: op4Idx.value },
      { fromOp: 3, toOp: 2, amount: op3Idx.value },
      { fromOp: 2, toOp: 1, amount: op2Idx.value },
      { fromOp: 1, toOp: 0, amount: op1Idx.value },
    ];
  } else {
    edges = [
      { fromOp: 4, toOp: 3, amount: op4Idx.value },
      { fromOp: 3, toOp: 2, amount: op3Idx.value },
      { fromOp: 2, toOp: 1, amount: op2Idx.value },
      { fromOp: 1, toOp: 0, amount: op1Idx.value },
    ];
  }

  return {
    algorithmId,
    algorithmLabel: FM_ALGORITHM_LABELS[algorithmId],
    operators,
    edges,
  };
}

interface ChainSpineNode extends Node {
  type: string;
  body?: ChainSpineNode[] | ChainSpineNode;
  expression?: ChainSpineNode;
  callee?: ChainSpineNode;
  object?: ChainSpineNode;
  property?: { name?: string; start: number };
  computed?: boolean;
}

function stripOldFmRoutingFromBlock(blockCode: string): string {
  const trimmed = blockCode.trim();
  let ast: ChainSpineNode;
  try {
    ast = parse(trimmed, { ecmaVersion: 2022, allowAwaitOutsideFunction: true }) as unknown as ChainSpineNode;
  } catch {
    return trimmed;
  }
  const stmt = Array.isArray(ast.body) ? ast.body[0] : undefined;
  if (
    !stmt ||
    stmt.type !== 'LabeledStatement' ||
    !stmt.body ||
    Array.isArray(stmt.body) ||
    stmt.body.type !== 'ExpressionStatement' ||
    !stmt.body.expression
  ) {
    return trimmed;
  }

  const exprStmt = stmt.body;
  let cur: ChainSpineNode | undefined = exprStmt.expression;
  const kept: string[] = [];

  while (
    cur &&
    cur.type === 'CallExpression' &&
    cur.callee?.type === 'MemberExpression' &&
    !cur.callee.computed &&
    cur.callee.property
  ) {
    const methodName = cur.callee.property.name ?? '';
    if (!ROUTING_METHODS_TO_STRIP.has(methodName)) {
      kept.push('.' + trimmed.slice(cur.callee.property.start, cur.end).trim());
    }
    cur = cur.callee.object;
  }

  if (!cur) return trimmed;
  const labelPrefix = trimmed.slice(stmt.start, exprStmt.start).trim();
  const rootCall = trimmed.slice(cur.start, cur.end).trim();
  kept.reverse();
  return kept.length > 0 ? `${labelPrefix} ${rootCall}\n  ${kept.join('\n  ')}` : `${labelPrefix} ${rootCall}`;
}

/**
 * Applies a 4-operator Superdough FM algorithm preset onto the target stem,
 * seeding live ControlBus values and keeping multi-line Strudel formatting clean.
 */
export function applyFmAlgorithmPreset(
  code: string,
  stemId: string,
  algoId: FmAlgorithmId,
): string {
  const normalizedId = stemId.startsWith('$') ? stemId : `$${stemId}`;
  const stem = parseStems(code).find((s) => s.id === normalizedId);
  if (!stem) return code;

  const cleanStemName = normalizedId.replace(/^\$/, '');
  const rawBlock = code.slice(stem.stmtStart, stem.stmtEnd);
  let block = stripOldFmRoutingFromBlock(rawBlock);

  const presetSpecs: Record<FmAlgorithmId, Array<{ method: string; val: number }>> = {
    cascade: [
      { method: 'fm', val: 2.5 },
      { method: 'fm2', val: 1.8 },
      { method: 'fm3', val: 1.2 },
      { method: 'fm4', val: 0.8 },
      { method: 'fmh', val: 1 },
      { method: 'fmh2', val: 2 },
      { method: 'fmh3', val: 3 },
      { method: 'fmh4', val: 4 },
    ],
    'dual-stack': [
      { method: 'fm', val: 2.4 },
      { method: 'fm2', val: 1.8 },
      { method: 'fm30', val: 2.0 },
      { method: 'fm4', val: 1.4 },
      { method: 'fmh', val: 1 },
      { method: 'fmh2', val: 2 },
      { method: 'fmh3', val: 1.5 },
      { method: 'fmh4', val: 3 },
    ],
    branch: [
      { method: 'fm', val: 2.5 },
      { method: 'fm2', val: 1.8 },
      { method: 'fm3', val: 1.3 },
      { method: 'fm42', val: 1.5 },
      { method: 'fmh', val: 1 },
      { method: 'fmh2', val: 2 },
      { method: 'fmh3', val: 3 },
      { method: 'fmh4', val: 4 },
    ],
    parallel: [
      { method: 'fm', val: 2.2 },
      { method: 'fm20', val: 1.6 },
      { method: 'fm30', val: 1.2 },
      { method: 'fm40', val: 0.9 },
      { method: 'fmh', val: 1 },
      { method: 'fmh2', val: 2 },
      { method: 'fmh3', val: 3 },
      { method: 'fmh4', val: 5 },
    ],
  };

  for (const item of presetSpecs[algoId]) {
    const knobKey = `${cleanStemName}.${item.method}`;
    controlBus.setScaled(knobKey, item.val);
    const res = upsertStemKnobBinding(block, normalizedId, item.method, knobKey, item.val);
    block = res.code;
  }

  block = formatStrudelBlock(block);
  return applyBlockToCode(code, block, normalizedId, 'mutate');
}
