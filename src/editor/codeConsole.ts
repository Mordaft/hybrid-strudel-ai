import { EditorState } from '@codemirror/state';
import { EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { foldService, codeFolding } from '@codemirror/language';
import { appStore, type StemMeta } from '../state/appStore.ts';
import { orbitMixer } from '../audio/orbitMixer.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import { strudelEngine } from '../audio/strudelEngine.ts';
import { findStemAtOffset, parseStems } from './stemParser.ts';
import { strudelAutocompleteExtension, strudelSyntaxExtension } from './strudelTheme.ts';
import { StemGutterOverlay } from './stemGutter.ts';
import { CodeMinimap } from './codeMinimap.ts';

export interface CodeConsoleCallbacks {
  onEvaluate(code: string): Promise<boolean> | void;
  onStop(): void;
  onMutateStem(stemId: string): void;
  onMuteAllToggle(muted: boolean): void;
}

export interface CodeConsoleHandle {
  getCode(): string;
  setCode(nextCode: string, focusStemId?: string, preserveCursor?: boolean): void;
  updateVuMeters(): void;
  focus(): void;
  destroy(): void;
}

const CLEAR_TEMPLATE = `$main: s("bd*4")\n  .bank("core909")\n  .gain(0.85)`;

export function mountCodeConsole(
  host: HTMLElement,
  callbacks: CodeConsoleCallbacks,
): CodeConsoleHandle {
  host.innerHTML = `
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <div class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">
        <span>CONSOLA STRUDEL // CODEMIRROR 6</span>
        <span data-stem-count class="px-1.5 py-0.5 rounded bg-chassis-950 border border-chassis-700 text-cyan-300">4 STEMS</span>
        <span class="text-emerald-400 hidden md:inline">ORBITS AUTO</span>
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[10px]">
        <button type="button" data-auto-eval class="hw-btn px-2 py-1 rounded text-slate-400" title="Auto-evaluar al editar (si pasa validación AST)">AUTO</button>
        <button type="button" data-run-code class="hw-btn px-2.5 py-1 rounded text-emerald-300 border-emerald-500/40" title="Evaluar (Ctrl+Enter)">▶ RUN</button>
        <button type="button" data-stop-code class="hw-btn px-2 py-1 rounded text-slate-300" title="Detener (Ctrl+.)">■ STOP</button>
        <button type="button" data-clear-code class="hw-btn px-2 py-1 rounded text-slate-300" title="Limpiar a plantilla mínima (deshacer con Ctrl+Z)">CLEAR</button>
        <button type="button" data-mute-all class="hw-btn px-2 py-1 rounded text-amber-300">MUTE ALL</button>
      </div>
    </div>

    <div data-error-banner class="hidden rounded px-2.5 py-1.5 bg-rose-950/70 border border-rose-500/50 font-mono text-[11px] text-rose-200 whitespace-pre-wrap"></div>

    <div class="hw-bezel rounded flex-1 min-h-0 flex overflow-clip">
      <div data-stem-gutter></div>
      <div data-cm-host class="flex-1 min-w-0 min-h-0 overflow-clip"></div>
      <div data-minimap-host class="hidden sm:block w-14 shrink-0 border-l border-chassis-700/80 bg-chassis-950"></div>
    </div>
  `;

  const stemCountEl = host.querySelector<HTMLElement>('[data-stem-count]')!;
  const autoBtn = host.querySelector<HTMLButtonElement>('[data-auto-eval]')!;
  const muteAllBtn = host.querySelector<HTMLButtonElement>('[data-mute-all]')!;
  const errorBanner = host.querySelector<HTMLElement>('[data-error-banner]')!;
  const gutterHost = host.querySelector<HTMLElement>('[data-stem-gutter]')!;
  const cmHost = host.querySelector<HTMLElement>('[data-cm-host]')!;
  const minimapHost = host.querySelector<HTMLElement>('[data-minimap-host]')!;

  let currentStems: StemMeta[] = parseStems(appStore.code.value, appStore.stems.value);
  let autoEvalEnabled = false;
  let allMuted = false;
  let parseTimer: number | undefined;
  let autoEvalTimer: number | undefined;

  const minimap = new CodeMinimap(minimapHost);
  const gutter = new StemGutterOverlay(gutterHost, {
    onFocusStem: (stem) => {
      appStore.activeStemId.set(stem.id);
      const pos = Math.max(0, Math.min(view.state.doc.length, stem.stmtStart));
      view.dispatch({
        selection: { anchor: pos },
        scrollIntoView: true,
      });
      view.focus();
    },
    onToggleMute: (stem) => {
      const next = !stem.muted;
      orbitMixer.setMuted(stem.orbit, next);
      appStore.stems.update((list) =>
        list.map((s) => (s.id === stem.id ? { ...s, muted: next } : s)),
      );
    },
    onToggleSolo: (stem) => {
      const next = !stem.solo;
      orbitMixer.setSolo(stem.orbit, next);
      appStore.stems.update((list) =>
        list.map((s) => (s.id === stem.id ? { ...s, solo: next } : s)),
      );
    },
    onMutateStem: (stem) => {
      appStore.activeStemId.set(stem.id);
      callbacks.onMutateStem(stem.id);
    },
  });

  const stemFoldService = foldService.of((state, lineStart) => {
    const line = state.doc.lineAt(lineStart);
    const stem = currentStems.find((s) => s.lineStart === line.number && s.stmtEnd > line.to + 1);
    if (!stem) return null;
    return {
      from: line.to,
      to: Math.min(state.doc.length, stem.stmtEnd),
    };
  });

  const refreshParsedStems = (docText: string) => {
    const parsed = parseStems(docText, appStore.stems.value);
    if (parsed.length > 0 || !docText.trim()) {
      appStore.stems.set(parsed);
    }
  };

  const scheduleAutoEval = (docText: string) => {
    if (!autoEvalEnabled) return;
    window.clearTimeout(autoEvalTimer);
    autoEvalTimer = window.setTimeout(async () => {
      const validation = await validateStrudelCode(docText, () => strudelEngine.ensureScopeReady());
      if (validation.valid) {
        void callbacks.onEvaluate(docText);
      }
    }, 550);
  };

  const view = new EditorView({
    state: EditorState.create({
      doc: appStore.code.value,
      extensions: [
        lineNumbers(),
        history(),
        codeFolding(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        javascript(),
        stemFoldService,
        strudelSyntaxExtension,
        strudelAutocompleteExtension,
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              void callbacks.onEvaluate(view.state.doc.toString());
              return true;
            },
          },
          {
            key: 'Mod-.',
            run: () => {
              callbacks.onStop();
              return true;
            },
          },
          {
            key: 'Alt-Enter',
            run: () => {
              const active = appStore.activeStemId.value;
              if (active) callbacks.onMutateStem(active);
              return true;
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const docText = update.state.doc.toString();
            appStore.code.set(docText);
            window.clearTimeout(parseTimer);
            parseTimer = window.setTimeout(() => refreshParsedStems(docText), 90);
            scheduleAutoEval(docText);
          }

          if (update.selectionSet && !update.docChanged) {
            const head = update.state.selection.main.head;
            const stem = findStemAtOffset(currentStems, head);
            if (stem && stem.id !== appStore.activeStemId.value) {
              appStore.activeStemId.set(stem.id);
            }
          }

          if (update.geometryChanged || update.viewportChanged) {
            gutter.syncPositions();
            minimap.draw();
          }
        }),
      ],
    }),
    parent: cmHost,
  });

  gutter.attachView(view);
  minimap.attachView(view);

  const onScroll = () => {
    gutter.syncPositions();
    minimap.draw();
  };
  view.scrollDOM.addEventListener('scroll', onScroll, { passive: true });

  const unsubActive = appStore.activeStemId.subscribe(() => {
    gutter.rebuild(currentStems);
  });

  const unsubStems = appStore.stems.subscribe((stems) => {
    currentStems = stems;
    stemCountEl.textContent = `${stems.length} STEM${stems.length === 1 ? '' : 'S'}`;
    gutter.rebuild(stems);
    minimap.update(stems);
  }, true);

  refreshParsedStems(appStore.code.value);
  requestAnimationFrame(() => {
    gutter.syncPositions();
    minimap.draw();
  });

  const unsubError = appStore.evalError.subscribe((err) => {
    if (err) {
      errorBanner.textContent = err;
      errorBanner.classList.remove('hidden');
    } else {
      errorBanner.classList.add('hidden');
    }
    requestAnimationFrame(() => {
      gutter.syncPositions();
      minimap.draw();
    });
  });

  host.querySelector('[data-run-code]')!.addEventListener('click', () => {
    void callbacks.onEvaluate(view.state.doc.toString());
  });

  host.querySelector('[data-stop-code]')!.addEventListener('click', () => {
    callbacks.onStop();
  });

  host.querySelector('[data-clear-code]')!.addEventListener('click', () => {
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: CLEAR_TEMPLATE },
      selection: { anchor: 0 },
    });
    view.focus();
  });

  autoBtn.addEventListener('click', () => {
    autoEvalEnabled = !autoEvalEnabled;
    autoBtn.className = autoEvalEnabled
      ? 'hw-btn px-2 py-1 rounded bg-cyan-500/20 border-cyan-400 text-cyan-200'
      : 'hw-btn px-2 py-1 rounded text-slate-400';
  });

  muteAllBtn.addEventListener('click', () => {
    allMuted = !allMuted;
    muteAllBtn.classList.toggle('border-rose-500', allMuted);
    muteAllBtn.classList.toggle('text-rose-300', allMuted);
    callbacks.onMuteAllToggle(allMuted);
  });

  return {
    getCode(): string {
      return view.state.doc.toString();
    },
    setCode(nextCode: string, focusStemId?: string, preserveCursor = false): void {
      const current = view.state.doc.toString();
      if (current !== nextCode) {
        const prevAnchor = Math.min(nextCode.length, view.state.selection.main.head);
        const prevScrollTop = view.scrollDOM.scrollTop;
        view.dispatch({
          changes: { from: 0, to: current.length, insert: nextCode },
          selection: preserveCursor ? { anchor: prevAnchor } : undefined,
        });
        if (preserveCursor) {
          view.scrollDOM.scrollTop = prevScrollTop;
        }
      }
      refreshParsedStems(nextCode);
      if (focusStemId && !preserveCursor) {
        const target = currentStems.find((s) => s.id === focusStemId);
        if (target) {
          const pos = Math.max(0, Math.min(view.state.doc.length, target.stmtStart));
          view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
        }
      }
    },
    updateVuMeters(): void {
      gutter.updateVuLevels((orbit) => orbitMixer.readOrbitRms(orbit));
    },
    focus(): void {
      view.focus();
    },
    destroy(): void {
      window.clearTimeout(parseTimer);
      window.clearTimeout(autoEvalTimer);
      view.scrollDOM.removeEventListener('scroll', onScroll);
      unsubActive();
      unsubStems();
      unsubError();
      minimap.destroy();
      view.destroy();
    },
  };
}
