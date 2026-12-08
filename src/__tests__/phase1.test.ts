import { describe, expect, it } from 'vitest';
import { EditorState } from '@codemirror/state';
import { history, undo } from '@codemirror/commands';
import { findStemAtOffset, parseStems } from '../editor/stemParser.ts';
import { applyBlockToCode, computeMinimapLines } from '../editor/codePatcher.ts';
import { DSP_METER_PROCESSOR_NAME, DSP_METER_WORKLET_CODE } from '../audio/worklets/dspMeter.worklet.ts';
import { INITIAL_CODE } from '../state/appStore.ts';

describe('Phase 1 — Stem Offsets & Cursor Focus Tracking', () => {
  it('captures exact stmtStart/stmtEnd offsets and tracks cursor across all 4 stems', () => {
    const stems = parseStems(INITIAL_CODE);
    expect(stems).toHaveLength(4);

    for (const stem of stems) {
      expect(stem.stmtStart).toBeGreaterThanOrEqual(0);
      expect(stem.stmtEnd).toBeGreaterThan(stem.stmtStart);
      const sliced = INITIAL_CODE.slice(stem.stmtStart, stem.stmtEnd);
      expect(sliced.startsWith(stem.id)).toBe(true);

      const mid = Math.floor((stem.stmtStart + stem.stmtEnd) / 2);
      expect(findStemAtOffset(stems, mid)?.id).toBe(stem.id);
    }
  });
});

describe('Phase 1 — Minimap Line Geometry & Color Attribution', () => {
  it('attributes line colors per stem and handles comments and blank lines', () => {
    const codeWithComment = `// Global intro\n${INITIAL_CODE}`;
    const stems = parseStems(codeWithComment);
    const lines = computeMinimapLines(codeWithComment, stems);

    expect(lines[0].color).toBe('#475569');
    expect(lines[1].color).toBe(stems[0].color);
    expect(lines[2].indentRatio).toBeGreaterThan(0);

    const arpLine = lines.find((l) => l.line === stems[2].lineStart);
    expect(arpLine?.color).toBe(stems[2].color);
  });
});

describe('Phase 1 — CodeMirror 6 Headless State & Undo History', () => {
  it('supports CLEAR replacement and restores multi-stem code on undo', () => {
    let state = EditorState.create({
      doc: INITIAL_CODE,
      extensions: [history()],
    });

    const replaced = applyBlockToCode(
      state.doc.toString(),
      '$bass: n("0 7").scale("C:minor").s("acid303")',
      '$bass',
      'mutate',
    );
    expect(replaced).toContain('C:minor');

    state = state.update({
      changes: { from: 0, to: state.doc.length, insert: '$main: s("bd*4").bank("core909")' },
    }).state;
    expect(state.doc.toString()).toBe('$main: s("bd*4").bank("core909")');

    const didUndo = undo({
      state,
      dispatch: (tr) => {
        state = tr.state;
      },
    });
    expect(didUndo).toBe(true);
    expect(state.doc.toString()).toBe(INITIAL_CODE);
  });
});

describe('Phase 1 — DSP Telemetry AudioWorklet Syntax & Execution', () => {
  it('compiles cleanly and posts bounded dspLoadPercent telemetry', () => {
    const registered: Record<string, { new (): { port: { postMessage: (msg: unknown) => void }; process: (inputs: Float32Array[][]) => boolean } }> = {};

    class MockAudioWorkletProcessor {
      port = {
        messages: [] as unknown[],
        postMessage: (msg: unknown) => {
          this.port.messages.push(msg);
        },
      };
    }

    const factory = new Function(
      'AudioWorkletProcessor',
      'registerProcessor',
      'sampleRate',
      DSP_METER_WORKLET_CODE,
    );

    factory(
      MockAudioWorkletProcessor,
      (name: string, ctor: typeof MockAudioWorkletProcessor) => {
        registered[name] = ctor as unknown as (typeof registered)[string];
      },
      48000,
    );

    const ProcessorCtor = registered[DSP_METER_PROCESSOR_NAME];
    expect(ProcessorCtor).toBeDefined();

    const instance = new ProcessorCtor();
    const silentInput = [[new Float32Array(128), new Float32Array(128)]];
    for (let i = 0; i < 80; i++) {
      expect(instance.process(silentInput)).toBe(true);
    }

    const messages = (instance.port as unknown as { messages: Array<{ dspLoadPercent: number; rms: number }> }).messages;
    expect(messages.length).toBeGreaterThanOrEqual(1);
    expect(messages[0].dspLoadPercent).toBeGreaterThanOrEqual(0);
    expect(messages[0].dspLoadPercent).toBeLessThanOrEqual(100);
  });
});
