import type { VisualCartridgePlugin, VisualFrameState } from '../pluginTypes.ts';

export const BUILTIN_SPECTRUM_CARTRIDGE_ID = 'builtin:spectrum-matrix';

/**
 * Built-in alternate Visual Cartridge: Full-screen 48-band high-resolution FFT analyzer
 * + multi-stem orbit energy bars + 16-step clock pulse bar.
 * Validates dynamic cartridge hot-swapping inside TftCartridgeHost.
 */
export function createSpectrumMatrixCartridge(): VisualCartridgePlugin {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let currentDpr = 1;
  const peaks = new Float32Array(48);

  return {
    id: BUILTIN_SPECTRUM_CARTRIDGE_ID,
    type: 'visual-cartridge',
    name: 'SPECTRUM + STEM MATRIX',
    version: '1.0.0',
    author: 'Strudel AI',
    renderer: 'canvas2d',

    mount(targetCanvas) {
      canvas = targetCanvas;
      ctx = targetCanvas.getContext('2d');
      currentDpr = window.devicePixelRatio || 1;
      peaks.fill(0);
    },

    resize(_w, _h, dpr) {
      currentDpr = dpr;
    },

    render(frame: VisualFrameState) {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = currentDpr;

      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, w, h);

      // Subtle scanlines
      ctx.fillStyle = 'rgba(34, 211, 238, 0.03)';
      for (let sy = 0; sy < h; sy += 4 * dpr) {
        ctx.fillRect(0, sy, w, dpr);
      }

      const pad = 10 * dpr;
      const stemStripH = 32 * dpr;
      const specH = Math.max(40 * dpr, h - pad * 2 - stemStripH - 12 * dpr);

      // 48-band high-res FFT
      const bars = 48;
      const gap = 2 * dpr;
      const barW = Math.max(2 * dpr, (w - pad * 2 - gap * (bars - 1)) / bars);
      const freq = frame.frequency;

      for (let i = 0; i < bars; i++) {
        const bin = Math.min(
          freq.length - 1,
          Math.max(1, Math.floor(Math.pow(i / bars, 1.75) * freq.length * 0.78)),
        );
        const val = freq.length > 0 ? freq[bin] / 255 : 0;
        peaks[i] = Math.max(val, peaks[i] - 0.016);

        const bh = Math.max(2 * dpr, val * (specH - 14 * dpr));
        const bx = pad + i * (barW + gap);
        const by = pad + specH - bh;

        const grad = ctx.createLinearGradient(0, pad + specH, 0, pad);
        grad.addColorStop(0, '#10b981');
        grad.addColorStop(0.65, '#22d3ee');
        grad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, barW, bh);

        const py = pad + specH - peaks[i] * (specH - 14 * dpr) - 2 * dpr;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(bx, py, barW, 1.6 * dpr);
      }

      // Multi-stem Orbit Energy Row at bottom
      const stems = frame.stems;
      const rowY = h - pad - stemStripH;
      const count = Math.max(1, stems.length);
      const cardGap = 6 * dpr;
      const cardW = (w - pad * 2 - cardGap * (count - 1)) / count;

      ctx.font = `700 ${Math.round(9 * dpr)}px monospace`;
      ctx.textAlign = 'left';

      for (let s = 0; s < stems.length; s++) {
        const stem = stems[s];
        const sx = pad + s * (cardW + cardGap);
        ctx.beginPath();
        ctx.roundRect(sx, rowY, cardW, stemStripH, 4 * dpr);
        ctx.fillStyle = '#0c121d';
        ctx.fill();
        ctx.strokeStyle = stem.muted ? '#334155' : stem.color;
        ctx.lineWidth = dpr;
        ctx.stroke();

        ctx.fillStyle = stem.muted ? '#64748b' : stem.color;
        ctx.fillText(stem.label, sx + 6 * dpr, rowY + 12 * dpr);

        // Energy bar
        const meterW = Math.max(4 * dpr, cardW - 12 * dpr);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx + 6 * dpr, rowY + 19 * dpr, meterW, 6 * dpr);
        ctx.fillStyle = stem.color;
        ctx.fillRect(sx + 6 * dpr, rowY + 19 * dpr, meterW * Math.min(1, stem.rms), 6 * dpr);
      }

      ctx.fillStyle = '#67e8f9';
      ctx.font = `700 ${Math.round(9 * dpr)}px monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(
        `CARTRIDGE // SPECTRUM + STEM MATRIX · STEP ${frame.step16 >= 0 ? frame.step16 + 1 : '--'}/16`,
        pad,
        pad + 8 * dpr,
      );
    },

    unmount() {
      canvas = null;
      ctx = null;
    },
  };
}
