import type { VisualFrameState } from '../plugins/pluginTypes.ts';

const BAR_COUNT = 28;
const SEGMENT_COUNT = 12;

/**
 * Logarithmic segmented LED FFT spectrum analyzer with pre-allocated peak-hold ballistics.
 */
export class SpectrogramRenderer {
  private readonly peaks = new Float32Array(BAR_COUNT);
  private readonly holdTimers = new Uint8Array(BAR_COUNT);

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
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4 * dpr);
    ctx.fillStyle = '#05080e';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = dpr;
    ctx.stroke();
    ctx.clip();

    const freq = frame.frequency;
    const padX = 6 * dpr;
    const topPad = 15 * dpr;
    const bottomPad = 5 * dpr;
    const usableW = Math.max(10, w - padX * 2);
    const usableH = Math.max(10, h - topPad - bottomPad);
    const gap = 2 * dpr;
    const barW = Math.max(2 * dpr, (usableW - gap * (BAR_COUNT - 1)) / BAR_COUNT);
    const segGap = 1.4 * dpr;
    const segH = Math.max(1.5 * dpr, (usableH - segGap * (SEGMENT_COUNT - 1)) / SEGMENT_COUNT);

    for (let b = 0; b < BAR_COUNT; b++) {
      const normBin = Math.pow(b / BAR_COUNT, 1.85);
      const binIdx = Math.min(freq.length - 1, Math.max(1, Math.floor(normBin * freq.length * 0.72)));
      const level = freq.length > 0 ? freq[binIdx] / 255 : 0;

      if (level >= this.peaks[b]) {
        this.peaks[b] = level;
        this.holdTimers[b] = 16;
      } else if (this.holdTimers[b] > 0) {
        this.holdTimers[b]--;
      } else {
        this.peaks[b] = Math.max(0, this.peaks[b] - 0.022);
      }

      const bx = x + padX + b * (barW + gap);
      const litSegments = Math.round(level * SEGMENT_COUNT);

      for (let s = 0; s < SEGMENT_COUNT; s++) {
        const sy = y + h - bottomPad - (s + 1) * segH - s * segGap;
        if (s < litSegments) {
          ctx.fillStyle = s >= SEGMENT_COUNT - 2 ? '#f59e0b' : s >= SEGMENT_COUNT - 5 ? '#22d3ee' : '#10b981';
        } else {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.36)';
        }
        ctx.fillRect(bx, sy, barW, segH);
      }

      // Floating peak-hold cap
      if (this.peaks[b] > 0.04) {
        const peakSeg = Math.min(SEGMENT_COUNT - 1, Math.floor(this.peaks[b] * SEGMENT_COUNT));
        const py = y + h - bottomPad - (peakSeg + 1) * segH - peakSeg * segGap;
        ctx.fillStyle = peakSeg >= SEGMENT_COUNT - 2 ? '#fbbf24' : '#67e8f9';
        ctx.fillRect(bx, py - 1.5 * dpr, barW, Math.max(1.5 * dpr, segH * 0.55));
      }
    }

    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = `600 ${Math.round(8.5 * dpr)}px monospace`;
    ctx.fillText('SPECTRUM · FFT PEAK', x + 6 * dpr, y + 11 * dpr);

    ctx.restore();
  }
}
