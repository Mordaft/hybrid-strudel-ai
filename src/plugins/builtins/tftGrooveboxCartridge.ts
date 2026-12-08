import type {
  VisualCartridgePlugin,
  VisualFrameState,
  VisualHostContext,
  VisualPointerEvent,
} from '../pluginTypes.ts';
import { OscilloscopeRenderer } from '../../tft/oscilloscope.ts';
import { SpectrogramRenderer } from '../../tft/spectrogram.ts';
import { StepSequencerRenderer } from '../../tft/stepSequencer.ts';
import { FmDiagramRenderer, type FmDialHit } from '../../tft/fmDiagram.ts';

export const BUILTIN_GROOVEBOX_CARTRIDGE_ID = 'builtin:tft-groovebox';

export function createTftGrooveboxCartridge(): VisualCartridgePlugin {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let host: VisualHostContext | null = null;
  let currentDpr = 1;

  const scope = new OscilloscopeRenderer();
  const spectrogram = new SpectrogramRenderer();
  const sequencer = new StepSequencerRenderer();
  const fmGraph = new FmDiagramRenderer();

  let activeDialDrag: {
    hit: FmDialHit;
    startY: number;
    lastValue: number;
  } | null = null;

  const clampDialValue = (param: 'ratio' | 'index', val: number): number => {
    if (param === 'ratio') {
      return Number(Math.min(8, Math.max(0.25, val)).toFixed(2));
    }
    return Number(Math.min(16, Math.max(0, val)).toFixed(2));
  };

  return {
    id: BUILTIN_GROOVEBOX_CARTRIDGE_ID,
    type: 'visual-cartridge',
    name: 'GROOVEBOX TFT (4-VIEW)',
    version: '1.0.0',
    author: 'Strudel AI',
    renderer: 'canvas2d',

    mount(targetCanvas, hostCtx) {
      canvas = targetCanvas;
      ctx = targetCanvas.getContext('2d');
      host = hostCtx;
      currentDpr = window.devicePixelRatio || 1;
    },

    resize(_width, _height, dpr) {
      currentDpr = dpr;
    },

    render(frame: VisualFrameState) {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = currentDpr;

      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, w, h);

      const pad = 4 * dpr;
      const gap = 5 * dpr;

      // Vertical band proportions matching M-VAVE FM-1 / Groovebox mockups:
      // Band 1 (~41%): Oscilloscope (left) + FFT Peak Spectrum (right)
      // Band 2 (~21%): 16-Step Hardware LED Sequencer
      // Band 3 (~38%): 4-Operator FM Algorithm & Modulation Graph
      const innerH = Math.max(60 * dpr, h - pad * 2 - gap * 2);
      const topH = Math.floor(innerH * 0.41);
      const midH = Math.floor(innerH * 0.21);
      const botH = innerH - topH - midH;

      const innerW = Math.max(80 * dpr, w - pad * 2);
      const halfW = Math.floor((innerW - gap) * 0.5);

      const topY = pad;
      const midY = topY + topH + gap;
      const botY = midY + midH + gap;

      scope.render(ctx, frame, pad, topY, halfW, topH, dpr);
      spectrogram.render(ctx, frame, pad + halfW + gap, topY, innerW - halfW - gap, topH, dpr);
      sequencer.render(ctx, frame, pad, midY, innerW, midH, dpr);
      fmGraph.render(ctx, frame, pad, botY, innerW, botH, dpr);
    },

    onPointer(ev: VisualPointerEvent) {
      if (!host) return;

      if (ev.type === 'down' && ev.button === 0) {
        const dial = fmGraph.hitTestDial(ev.x, ev.y);
        if (dial) {
          activeDialDrag = {
            hit: dial,
            startY: ev.y,
            lastValue: dial.currentValue,
          };
          host.setCursor('ns-resize');
          host.onAdjustFmOperator(dial.op, dial.param, dial.currentValue, 'start');
          return;
        }

        if (fmGraph.hitTestAlgoPill(ev.x, ev.y)) {
          host.onCycleFmAlgorithm();
          return;
        }

        const stepIdx = sequencer.hitTest(ev.x, ev.y);
        if (stepIdx >= 0) {
          host.onToggleStep(stepIdx);
          return;
        }

        if (scope.hitTest(ev.x, ev.y)) {
          host.onToggleScopeSource();
          return;
        }
      } else if (ev.type === 'move') {
        if (activeDialDrag) {
          const range = activeDialDrag.hit.param === 'ratio' ? 8 : 16;
          const sensitivity = ev.shiftKey ? 420 : 110;
          const delta = ((activeDialDrag.startY - ev.y) / sensitivity) * range;
          const nextVal = clampDialValue(
            activeDialDrag.hit.param,
            activeDialDrag.hit.currentValue + delta,
          );
          activeDialDrag.lastValue = nextVal;
          host.onAdjustFmOperator(activeDialDrag.hit.op, activeDialDrag.hit.param, nextVal, 'change');
          return;
        }

        // Hover cursor feedback
        if (fmGraph.hitTestDial(ev.x, ev.y)) {
          host.setCursor('ns-resize');
        } else if (
          fmGraph.hitTestAlgoPill(ev.x, ev.y) ||
          sequencer.hitTest(ev.x, ev.y) >= 0 ||
          scope.hitTest(ev.x, ev.y)
        ) {
          host.setCursor('pointer');
        } else {
          host.setCursor('default');
        }
      } else if (ev.type === 'up' || ev.type === 'cancel') {
        if (activeDialDrag) {
          const { hit, lastValue } = activeDialDrag;
          activeDialDrag = null;
          host.setCursor('default');
          host.onAdjustFmOperator(hit.op, hit.param, lastValue, 'end');
        }
      }
    },

    unmount() {
      activeDialDrag = null;
      canvas = null;
      ctx = null;
      host = null;
    },
  };
}
