import type { VisualFrameState } from '../plugins/pluginTypes.ts';

export interface FmDialHit {
  op: 1 | 2 | 3 | 4;
  param: 'ratio' | 'index';
  currentValue: number;
}

/**
 * Interactive 4-Operator FM Algorithm & Modulation Graph sub-renderer (OP1–OP4).
 * Draws operator blocks, Bézier modulation cables with live signal pulses, and 8 draggable mini-dials.
 */
export class FmDiagramRenderer {
  private algoPillBounds = { x: 0, y: 0, w: 0, h: 0 };
  /** 8 mini-dial hit circles: 4 ops * 2 params (ratio, index) */
  private readonly dialHits: Array<{
    op: 1 | 2 | 3 | 4;
    param: 'ratio' | 'index';
    cx: number;
    cy: number;
    r: number;
    val: number;
  }> = [];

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
    this.dialHits.length = 0;

    // Top micro-header with clickable [ALG] preset pill
    const headerH = 14 * dpr;
    const pillW = Math.min(w * 0.62, 168 * dpr);
    const pillX = x + 4 * dpr;
    const pillY = y;

    this.algoPillBounds = {
      x: pillX / dpr,
      y: pillY / dpr,
      w: pillW / dpr,
      h: headerH / dpr,
    };

    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, headerH, 3 * dpr);
    ctx.fillStyle = '#0e1726';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = dpr;
    ctx.stroke();

    ctx.fillStyle = '#67e8f9';
    ctx.font = `700 ${Math.round(8 * dpr)}px monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(frame.fmAlgorithmLabel, pillX + 5 * dpr, pillY + 10 * dpr);

    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.fillText('DRAG DIALS · CLICK ALG', x + w - 4 * dpr, pillY + 10 * dpr);

    // 4 Operator Boxes (OP1..OP4)
    const boxesTop = y + headerH + 4 * dpr;
    const boxesH = Math.max(26 * dpr, h - headerH - 6 * dpr);
    const padX = 4 * dpr;
    const gap = 8 * dpr;
    const boxW = (w - padX * 2 - gap * 3) / 4;

    const portInX = new Float32Array(5);
    const portInY = new Float32Array(5);
    const portOutX = new Float32Array(5);
    const portOutY = new Float32Array(5);

    for (let idx = 0; idx < 4; idx++) {
      const op = frame.fmOperators[idx];
      const opNum = (idx + 1) as 1 | 2 | 3 | 4;
      const bx = x + padX + idx * (boxW + gap);
      const by = boxesTop;

      portInX[opNum] = bx + boxW * 0.22;
      portInY[opNum] = by + boxesH * 0.72;
      portOutX[opNum] = bx + boxW * 0.56;
      portOutY[opNum] = by + boxesH * 0.72;

      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxesH, 4 * dpr);
      ctx.fillStyle = '#070b12';
      ctx.fill();
      ctx.strokeStyle = op?.active ? 'rgba(34, 211, 238, 0.55)' : '#1e293b';
      ctx.lineWidth = dpr;
      ctx.stroke();

      // Operator badge (OP1..OP4)
      const tagW = Math.min(boxW * 0.44, 28 * dpr);
      const tagH = 12 * dpr;
      ctx.beginPath();
      ctx.roundRect(bx + 3 * dpr, by + 3 * dpr, tagW, tagH, 2 * dpr);
      ctx.fillStyle = op?.active ? 'rgba(34, 211, 238, 0.2)' : '#131b29';
      ctx.fill();

      ctx.fillStyle = op?.active ? '#22d3ee' : '#94a3b8';
      ctx.font = `700 ${Math.round(8.5 * dpr)}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`OP${opNum}`, bx + 3 * dpr + tagW * 0.5, by + 11.5 * dpr);

      // Internal modulation curve decorative trace
      ctx.strokeStyle = op?.active ? 'rgba(34, 211, 238, 0.45)' : 'rgba(71, 85, 105, 0.35)';
      ctx.lineWidth = 1.1 * dpr;
      ctx.beginPath();
      ctx.moveTo(bx + 6 * dpr, by + boxesH - 5 * dpr);
      ctx.quadraticCurveTo(
        bx + boxW * 0.34,
        by + boxesH * (op?.active ? 0.38 : 0.65),
        bx + boxW * 0.62,
        by + boxesH - 7 * dpr,
      );
      ctx.stroke();

      // Two interactive mini-dials on right edge of each OP card: Top = Ratio, Bottom = Index
      const dialR = Math.max(5.5 * dpr, Math.min(8 * dpr, boxesH * 0.17));
      const dialCx = bx + boxW - dialR - 5 * dpr;
      const ratioCy = by + dialR + 4 * dpr;
      const indexCy = by + boxesH - dialR - 4 * dpr;

      const ratioVal = op?.ratio ?? opNum;
      const indexVal = op?.index ?? 0;

      this.drawMiniDial(ctx, dialCx, ratioCy, dialR, Math.min(1, ratioVal / 8), '#22d3ee', `${ratioVal.toFixed(1)}x`, dpr);
      this.drawMiniDial(ctx, dialCx, indexCy, dialR, Math.min(1, indexVal / 12), '#f59e0b', indexVal.toFixed(1), dpr);

      this.dialHits.push(
        { op: opNum, param: 'ratio', cx: dialCx / dpr, cy: ratioCy / dpr, r: (dialR + 4 * dpr) / dpr, val: ratioVal },
        { op: opNum, param: 'index', cx: dialCx / dpr, cy: indexCy / dpr, r: (dialR + 4 * dpr) / dpr, val: indexVal },
      );
    }

    // Carrier OUT terminal at bottom-left of OP1
    portInX[0] = x + padX + 4 * dpr;
    portInY[0] = boxesTop + boxesH - 3 * dpr;

    // Draw Bézier Modulation Routing Cables
    const pulseT = ((frame.cycle * 2) % 1 + 1) % 1;
    for (const edge of frame.fmEdges) {
      const sx = portOutX[edge.fromOp];
      const sy = portOutY[edge.fromOp];
      const tx = edge.toOp === 0 ? portOutX[edge.fromOp] - 10 * dpr : portInX[edge.toOp];
      const ty = edge.toOp === 0 ? boxesTop + boxesH - 2 * dpr : portInY[edge.toOp];
      const active = edge.amount > 0.01;
      const color = edge.toOp === 0 ? '#22d3ee' : '#f59e0b';

      const cpx1 = (sx + tx) * 0.5;
      const cpy1 = sy - 12 * dpr;
      const cpx2 = (sx + tx) * 0.5;
      const cpy2 = ty + 10 * dpr;

      ctx.save();
      if (!active) {
        ctx.setLineDash([3 * dpr, 3 * dpr]);
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = dpr;
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.min(2.6, 1.2 + edge.amount * 0.2) * dpr;
        ctx.shadowColor = color;
        ctx.shadowBlur = 5 * dpr;
      }

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(cpx1, cpy1, cpx2, cpy2, tx, ty);
      ctx.stroke();

      // Animated signal pulse dot along active cables while playing
      if (active && frame.isPlaying) {
        const u = 1 - pulseT;
        const px =
          u * u * u * sx +
          3 * u * u * pulseT * cpx1 +
          3 * u * pulseT * pulseT * cpx2 +
          pulseT * pulseT * pulseT * tx;
        const py =
          u * u * u * sy +
          3 * u * u * pulseT * cpy1 +
          3 * u * pulseT * pulseT * cpy2 +
          pulseT * pulseT * pulseT * ty;

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(px, py, 2 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  hitTestAlgoPill(cssX: number, cssY: number): boolean {
    const b = this.algoPillBounds;
    return cssX >= b.x && cssX <= b.x + b.w && cssY >= b.y && cssY <= b.y + b.h;
  }

  hitTestDial(cssX: number, cssY: number): FmDialHit | null {
    for (const d of this.dialHits) {
      const dx = cssX - d.cx;
      const dy = cssY - d.cy;
      if (dx * dx + dy * dy <= d.r * d.r) {
        return { op: d.op, param: d.param, currentValue: d.val };
      }
    }
    return null;
  }

  private drawMiniDial(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    norm: number,
    color: string,
    text: string,
    dpr: number,
  ): void {
    const startRad = (135 * Math.PI) / 180;
    const endRad = ((135 + Math.min(1, Math.max(0, norm)) * 270) * Math.PI) / 180;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = dpr;
    ctx.stroke();

    if (norm > 0.01) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, startRad, endRad);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();
    }

    const px = cx + Math.cos(endRad) * (r * 0.72);
    const py = cy + Math.sin(endRad) * (r * 0.72);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2 * dpr;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 ${Math.round(6.8 * dpr)}px monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(text, cx - r - 2.5 * dpr, cy + 2.5 * dpr);
  }
}
