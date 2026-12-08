import { evaluate as strudelEvaluate, isPattern, silence } from '@strudel/core';
import { transpiler } from '@strudel/transpiler';
import type { StrudelValidationResult } from './types.ts';

const ANTI_PATTERNS: Array<{ regex: RegExp; message: string }> = [
  {
    regex: /^\s*d\d+\s*\$/m,
    message: 'Sintaxis de TidalCycles/Haskell (`d1 $`) no válida en Strudel JS. Usa `$pista: ...`.',
  },
  {
    regex: /^\s*\$[a-zA-Z0-9_]+\s*=/m,
    message: 'Asignación `$pista = ...` detectada. En Strudel las pistas etiquetadas usan dos puntos: `$pista: ...`.',
  },
  {
    regex: /\.feedback\s*\(/,
    message: 'Método `.feedback()` no existe en Strudel. Usa `.delayfeedback()` o `.dfb()`.',
  },
  {
    regex: /\.s\(\s*["']fm:synth["']\s*\)/,
    message: '`.s("fm:synth")` no existe. Usa `.s("sine").fm(index).fmh(ratio)` o un sinte registrado.',
  },
  {
    regex: /\b(?:window|document|fetch|eval|Function|localStorage|sessionStorage|indexedDB)\b/,
    message: 'Identificador de navegador no permitido dentro de un patrón Strudel generado por IA.',
  },
];

export function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:js|javascript|strudel|ts)?\s*\n([\s\S]*?)\n```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * 3-stage Strudel validation pipeline:
 * 1. Static anti-pattern & safety checks (rejects Tidal syntax, DOM access, invalid aliases).
 * 2. Full AST transpilation via `@strudel/transpiler` (validates JS + mini-notation).
 * 3. Isolated dry-run `queryArc(0, 1)` ensuring a real Pattern with valid events is produced
 *    without ever touching the live playback scheduler.
 */
export async function validateStrudelCode(
  rawCode: string,
  ensureScope: () => Promise<void>,
): Promise<StrudelValidationResult> {
  const sanitizedCode = stripMarkdownFences(rawCode);
  const errors: string[] = [];
  const warnings: string[] = [];
  let eventCount = 0;

  if (!sanitizedCode) {
    return {
      valid: false,
      sanitizedCode,
      eventCount: 0,
      errors: ['El código generado está vacío.'],
      warnings,
    };
  }

  for (const rule of ANTI_PATTERNS) {
    if (rule.regex.test(sanitizedCode)) {
      errors.push(rule.message);
    }
  }

  if (errors.length > 0) {
    return { valid: false, sanitizedCode, eventCount: 0, errors, warnings };
  }

  // Stage 2: Transpile AST & mini-notation
  try {
    transpiler(sanitizedCode, { emitMiniLocations: false, emitWidgets: false });
  } catch (err) {
    errors.push(`Error de sintaxis/transpilación: ${err instanceof Error ? err.message : String(err)}`);
    return { valid: false, sanitizedCode, eventCount: 0, errors, warnings };
  }

  // Stage 3: Isolated dry-run evaluation & queryArc(0, 1)
  try {
    await ensureScope();

    // Temporarily stub Pattern.prototype.p in case repl hasn't initialized yet
    const proto = Object.getPrototypeOf(silence) as Record<string, unknown>;
    const hadP = typeof proto.p === 'function';
    const prevP = proto.p;
    if (!hadP) {
      proto.p = function (this: unknown) {
        return this;
      };
    }

    try {
      const { pattern } = await strudelEvaluate(sanitizedCode, transpiler, {
        emitMiniLocations: false,
        emitWidgets: false,
      });

      if (!isPattern(pattern)) {
        errors.push('La expresión evaluada no devolvió un Pattern válido de Strudel.');
      } else {
        const haps = pattern.queryArc(0, 1);
        eventCount = haps.length;
        if (eventCount === 0) {
          warnings.push('El patrón no generó eventos en el primer ciclo (0..1).');
        }
      }
    } finally {
      if (!hadP) {
        if (prevP === undefined) {
          delete proto.p;
        } else {
          proto.p = prevP;
        }
      }
    }
  } catch (err) {
    errors.push(`Error en dry-run de Strudel: ${err instanceof Error ? err.message : String(err)}`);
  }

  return {
    valid: errors.length === 0,
    sanitizedCode,
    eventCount,
    errors,
    warnings,
  };
}
