import { evaluate as strudelEvaluate, isPattern, silence } from '@strudel/core';
import { transpiler } from '@strudel/transpiler';
import type { VisualFrameState } from '../plugins/pluginTypes.ts';

/**
 * Evaluates a single stem block in dry-run (without touching the live audio scheduler)
 * and maps its first-cycle event onsets onto a 16-step LED trigger mask.
 * Caller should ensure Strudel `evalScope` has been initialized once beforehand.
 */
export async function evaluatePatternStepMask16(stemBlockCode: string): Promise<Uint8Array> {
  const mask = new Uint8Array(16);
  if (!stemBlockCode.trim()) return mask;

  try {
    const proto = Object.getPrototypeOf(silence) as Record<string, unknown>;
    const hadP = typeof proto.p === 'function';
    const prevP = proto.p;
    if (!hadP) {
      proto.p = function (this: unknown) {
        return this;
      };
    }

    try {
      const { pattern } = await strudelEvaluate(stemBlockCode, transpiler, {
        emitMiniLocations: false,
        emitWidgets: false,
      });
      if (isPattern(pattern)) {
        const haps = pattern.queryArc(0, 1);
        for (const hap of haps) {
          if (!hap.hasOnset()) continue;
          const rawOnset = hap.whole ? hap.whole.begin.valueOf() : hap.part.begin.valueOf();
          const frac = ((rawOnset % 1) + 1) % 1;
          const step = Math.min(15, Math.max(0, Math.floor(frac * 16 + 1e-6)));
          mask[step] = 1;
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
  } catch {
    // Ignore transient syntax errors while user is mid-keystroke
  }

  return mask;
}

/**
 * Interactive 16-Step Hardware LED Sequencer sub-renderer.
 * Active pattern triggers light in warm amber; running playhead step lights in neon cyan.
 */
export class StepSequencerRenderer {
  /** Pre-allocated CSS-pixel hit boxes: [x, y, w, h] * 16 */
  private readonly bounds = new Float32Array(16 * 4);

  render(
    ctx: CanvasRenderingContext2D,
    frame: VisualFrameState,
    x: number,
    y: number,
    w: number,
    h: number,
    dpr: number,
  ): void {
    ctx.save();

    const padX = 4 * dpr;
    const gap = 3.5 * dpr;
    const usableW = Math.max(32, w - padX * 2);
    const cellW = (usableW - gap * 15) / 16;
    const labelSpace = 11 * dpr;
    const cellY = y + labelSpace;
    const cellH = Math.max(12 * dpr, h - labelSpace - 2 * dpr);

    ctx.font = `600 ${Math.round(8 * dpr)}px monospace`;
    ctx.textAlign = 'center';

    for (let i = 0; i < 16; i++) {
      const cx = x + padX + i * (cellW + gap);
      const isPlayhead = frame.isPlaying && frame.step16 === i;
      const isActive = frame.stepMask16[i] === 1;

      // Record CSS-pixel hit box (including number header for generous click target)
      const base = i * 4;
      this.bounds[base] = cx / dpr;
      this.bounds[base + 1] = y / dpr;
      this.bounds[base + 2] = cellW / dpr;
      this.bounds[base + 3] = (labelSpace + cellH) / dpr;

      // Step number 1..16 (beat downbeats 1, 5, 9, 13 slightly brighter)
      ctx.fillStyle = isPlayhead
        ? '#67e8f9'
        : isActive
          ? '#fbbf24'
          : i % 4 === 0
            ? '#94a3b8'
            : '#475569';
      ctx.fillText(String(i + 1), cx + cellW * 0.5, y + 8.5 * dpr);

      // LED Pad body
      ctx.beginPath();
      ctx.roundRect(cx, cellY, cellW, cellH, 3 * dpr);

      if (isPlayhead) {
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 9 * dpr;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();

        // Center vertical playhead line accent (matches mockup step 6)
        ctx.strokeStyle = '#083344';
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(cx + cellW * 0.5, cellY + 2 * dpr);
        ctx.lineTo(cx + cellW * 0.5, cellY + cellH - 2 * dpr);
        ctx.stroke();
      } else if (isActive) {
        ctx.fillStyle = '#f59e0b';
        ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
        ctx.shadowBlur = 7 * dpr;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = dpr;
        ctx.stroke();
      } else {
        ctx.fillStyle = i % 4 === 0 ? '#151c28' : '#0f141e';
        ctx.fill();
        ctx.strokeStyle = '#263144';
        ctx.lineWidth = dpr;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  hitTest(cssX: number, cssY: number): number {
    for (let i = 0; i < 16; i++) {
      const b = i * 4;
      if (
        cssX >= this.bounds[b] &&
        cssX <= this.bounds[b] + this.bounds[b + 2] &&
        cssY >= this.bounds[b + 1] &&
        cssY <= this.bounds[b + 1] + this.bounds[b + 3]
      ) {
        return i;
      }
    }
    return -1;
  }
}
