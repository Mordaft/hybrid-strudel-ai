import type { VisualFrameState } from '../plugins/pluginTypes.ts';

/**
 * Stabilized zero-crossing hardware-style oscilloscope sub-renderer (zero allocations per frame).
 */
export class OscilloscopeRenderer {
  private lastX = 0;
  private lastY = 0;
  private lastW = 0;
  private lastH = 0;

  render(
    ctx: CanvasRenderingContext2D,
    frame: VisualFrameState,
    x: number,
    y: number,
    w: number,
    h: number,
    dpr: number,
  ): void {
    this.lastX = x / dpr;
    this.lastY = y / dpr;
    this.lastW = w / dpr;
    this.lastH = h / dpr;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4 * dpr);
    ctx.fillStyle = '#05080e';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = dpr;
    ctx.stroke();
    ctx.clip();

    // Subtle 4x4 oscilloscope graticule grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = dpr;
    ctx.beginPath();
    for (let gx = 1; gx < 4; gx++) {
      const px = x + (w * gx) / 4;
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + h);
    }
    for (let gy = 1; gy < 4; gy++) {
      const py = y + (h * gy) / 4;
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
    }
    ctx.stroke();

    // Rising-edge zero-crossing trigger with hysteresis
    const buf = frame.timeDomain;
    const searchLimit = Math.floor(buf.length * 0.5);
    let armed = false;
    let trigger = 0;
    for (let i = 1; i < searchLimit; i++) {
      if (buf[i] < -0.012) {
        armed = true;
      } else if (armed && buf[i - 1] < 0 && buf[i] >= 0) {
        trigger = i;
        break;
      }
    }

    const samplesToDraw = Math.min(256, buf.length - trigger);
    const padX = 5 * dpr;
    const drawW = Math.max(4, w - padX * 2);
    const midY = y + h * 0.52;
    const ampH = h * 0.4;
    const primaryColor =
      frame.scopeSource === 'stem' && frame.activeStem ? frame.activeStem.color : '#22d3ee';

    // Secondary subtle ghost harmonic trace (M-VAVE FM-1 dual-trace aesthetic)
    if (samplesToDraw > 8) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath();
      const offset = Math.min(24, buf.length - trigger - samplesToDraw);
      for (let i = 0; i < samplesToDraw; i++) {
        const px = x + padX + (i / (samplesToDraw - 1)) * drawW;
        const py = midY - buf[trigger + offset + i] * (ampH * 0.78);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Primary glowing waveform trace
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 1.8 * dpr;
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 6 * dpr;
      ctx.beginPath();
      for (let i = 0; i < samplesToDraw; i++) {
        const px = x + padX + (i / (samplesToDraw - 1)) * drawW;
        const py = midY - buf[trigger + i] * ampH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Source badge top-left
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = `600 ${Math.round(8.5 * dpr)}px monospace`;
    const sourceText =
      frame.scopeSource === 'stem' && frame.activeStem
        ? `SCOPE · ${frame.activeStem.id.toUpperCase()}`
        : 'SCOPE · MASTER';
    ctx.fillText(sourceText, x + 6 * dpr, y + 11 * dpr);

    ctx.restore();
  }

  hitTest(cssX: number, cssY: number): boolean {
    return (
      cssX >= this.lastX &&
      cssX <= this.lastX + this.lastW &&
      cssY >= this.lastY &&
      cssY <= this.lastY + this.lastH
    );
  }
}
