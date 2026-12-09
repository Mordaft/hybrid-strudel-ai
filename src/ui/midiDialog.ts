import type { MidiCurveType } from '../midi/profileSchema.ts';
import { midiProfileStore } from '../midi/profileStore.ts';
import { midiEngine } from '../midi/midiEngine.ts';
import { midiTargetRegistry } from '../midi/targetRegistry.ts';

export interface MidiDialogCallbacks {
  onToggleMapOverlay: (enabled: boolean) => void;
  onStatusNotice: (message: string) => void;
}

export interface MidiDialogHandle {
  open(): void;
  close(): void;
}

export function mountMidiDialog(
  parent: HTMLElement,
  callbacks: MidiDialogCallbacks,
): MidiDialogHandle {
  const dialog = document.createElement('dialog');
  dialog.id = 'midi-dialog';
  dialog.className = 'w-full !max-w-[min(58rem,95dvw)]';
  dialog.setAttribute('aria-labelledby', 'midi-dialog-title');

  dialog.innerHTML = `
    <div class="hw-panel rounded-xl text-slate-100 flex flex-col max-h-[88dvh] overflow-hidden">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90 gap-3">
        <div class="min-w-0">
          <h1 id="midi-dialog-title" class="font-mono text-sm font-bold tracking-wider text-amber-300 uppercase truncate">
            Web MIDI Universal // Perfiles Comunitarios &amp; MIDI Learn
          </h1>
          <p class="text-[11px] text-slate-400">
            Autodetección Plug &amp; Play · CC 7/14-bit · Encoders Relativos · Overrides Dexie · Exportación Comunitaria
          </p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white shrink-0">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 overflow-y-auto hw-scroll text-xs space-y-4">
        <!-- 1. Connection & Activity Bar -->
        <section class="hw-bezel rounded-lg p-3 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <div data-midi-status role="status" aria-live="polite" class="font-mono text-[11px] text-cyan-200 font-bold">
                Web MIDI listo
              </div>
              <div data-midi-activity class="font-mono text-[10px] text-slate-400">
                Actividad MIDI: esperando mensajes...
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <button type="button" data-midi-connect class="hw-btn px-2.5 py-1 rounded text-emerald-300 font-bold">
                CONECTAR WEB MIDI
              </button>
              <button type="button" data-midi-overlay-btn class="hw-btn px-2.5 py-1 rounded text-amber-300 font-bold">
                OVERLAY MIDI MAP
              </button>
            </div>
          </div>

          <div data-midi-ports class="flex flex-wrap gap-1.5 font-mono text-[10px]"></div>

          <!-- Virtual Hardware Simulator for Testing Plug & Play / MIDI Learn -->
          <details class="pt-2 border-t border-chassis-700/70">
            <summary class="cursor-pointer font-mono text-[10px] text-slate-300 select-none">
              Simulador Virtual MIDI (probar autodetección Plug &amp; Play y MIDI Learn sin hardware USB)
            </summary>
            <div class="pt-2 flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <select data-sim-device aria-label="Dispositivo virtual a simular" class="hw-bezel rounded px-2 py-1 text-cyan-200">
                <option value="M-VAVE SMK-25">M-VAVE SMK-25</option>
                <option value="M-VAVE SMC-Mixer">M-VAVE SMC-Mixer / FM-1</option>
                <option value="AKAI MPK mini 3">Akai MPK mini Mk3</option>
                <option value="Arturia Minilab3 MIDI">Arturia MiniLab 3 (Relativo)</option>
                <option value="Launch Control XL">Novation Launch Control XL</option>
                <option value="Generic USB Controller">Controlador Genérico</option>
              </select>
              <button type="button" data-sim-plug class="hw-btn px-2.5 py-1 rounded text-cyan-300">
                SIMULAR CONEXIÓN PLUG &amp; PLAY
              </button>
              <button type="button" data-sim-cc class="hw-btn px-2.5 py-1 rounded text-amber-300">
                ENVIAR CC 74 = 100
              </button>
              <button type="button" data-sim-note class="hw-btn px-2.5 py-1 rounded text-emerald-300">
                ENVIAR NOTE 43 (CH 10)
              </button>
            </div>
          </details>
        </section>

        <!-- 2. Community Profile Selector (3-Level Resolution) -->
        <section class="p-3 rounded-lg bg-chassis-950/75 border border-chassis-700 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Perfil MIDI Activo (3 Niveles)</h2>
              <span data-profile-source-badge class="px-1.5 py-0.5 rounded font-mono text-[9px] bg-chassis-800 text-slate-300">COMUNITARIO</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <button type="button" data-restore-base class="hidden hw-btn px-2 py-1 rounded text-amber-300">
                RESTAURAR PERFIL BASE
              </button>
              <button type="button" data-export-community class="hw-btn px-2.5 py-1 rounded text-emerald-300">
                EXPORTAR PARA LA COMUNIDAD
              </button>
              <label class="hw-btn px-2.5 py-1 rounded text-cyan-200 cursor-pointer">
                IMPORTAR .JSON
                <input type="file" data-import-profile accept=".json,.midi-profile.json" class="sr-only" />
              </label>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row gap-2">
            <select id="midi-profile-select" name="midi-profile" data-midi-profile-select aria-label="Selector de perfil MIDI comunitario" class="hw-bezel flex-1 rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400"></select>
          </div>
          <p data-profile-notes class="text-[11px] text-slate-400 leading-relaxed"></p>
          <div data-profile-feedback role="status" aria-live="polite" class="hidden hw-bezel rounded px-2.5 py-1.5 font-mono text-[10px] text-emerald-300"></div>
        </section>

        <!-- 3. MIDI Learn & Mapping Inspector -->
        <section class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Inspector de Mapeos &amp; MIDI Learn</h2>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <select data-learn-target aria-label="Destino para MIDI Learn" class="hw-bezel rounded px-2 py-1 text-slate-200 max-w-[16rem]"></select>
              <button type="button" data-learn-btn class="hw-btn px-2.5 py-1 rounded text-amber-300 font-bold">
                MIDI LEARN
              </button>
            </div>
          </div>

          <div class="overflow-x-auto hw-bezel rounded-lg">
            <table class="w-full text-left font-mono text-[10px] border-collapse">
              <thead>
                <tr class="border-b border-chassis-700 text-slate-400 bg-chassis-900/60">
                  <th class="px-2.5 py-1.5">Control</th>
                  <th class="px-2.5 py-1.5">Entrada MIDI</th>
                  <th class="px-2.5 py-1.5">Destino</th>
                  <th class="px-2.5 py-1.5">Curva</th>
                  <th class="px-2.5 py-1.5">Inv</th>
                  <th class="px-2.5 py-1.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody data-mappings-tbody></tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `;

  parent.appendChild(dialog);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  const statusEl = dialog.querySelector<HTMLElement>('[data-midi-status]')!;
  const activityEl = dialog.querySelector<HTMLElement>('[data-midi-activity]')!;
  const portsEl = dialog.querySelector<HTMLElement>('[data-midi-ports]')!;
  const profileSelect = dialog.querySelector<HTMLSelectElement>('[data-midi-profile-select]')!;
  const sourceBadgeEl = dialog.querySelector<HTMLElement>('[data-profile-source-badge]')!;
  const restoreBaseBtn = dialog.querySelector<HTMLButtonElement>('[data-restore-base]')!;
  const profileNotesEl = dialog.querySelector<HTMLElement>('[data-profile-notes]')!;
  const profileFeedbackEl = dialog.querySelector<HTMLElement>('[data-profile-feedback]')!;
  const learnTargetSelect = dialog.querySelector<HTMLSelectElement>('[data-learn-target]')!;
  const learnBtn = dialog.querySelector<HTMLButtonElement>('[data-learn-btn]')!;
  const mappingsTbody = dialog.querySelector<HTMLElement>('[data-mappings-tbody]')!;
  const simDeviceSelect = dialog.querySelector<HTMLSelectElement>('[data-sim-device]')!;

  const showFeedback = (msg: string, isError = false) => {
    profileFeedbackEl.classList.remove('hidden');
    profileFeedbackEl.textContent = msg;
    profileFeedbackEl.className = isError
      ? 'hw-bezel rounded px-2.5 py-1.5 font-mono text-[10px] text-rose-300 border-rose-500/40'
      : 'hw-bezel rounded px-2.5 py-1.5 font-mono text-[10px] text-emerald-300 border-emerald-500/40';
  };

  const refreshLearnTargets = () => {
    const prev = learnTargetSelect.value;
    learnTargetSelect.replaceChildren();
    for (const target of midiTargetRegistry.listAll()) {
      const opt = document.createElement('option');
      opt.value = target.id;
      opt.textContent = `[${target.category.toUpperCase()}] ${target.label}`;
      learnTargetSelect.appendChild(opt);
    }
    if (prev && Array.from(learnTargetSelect.options).some((o) => o.value === prev)) {
      learnTargetSelect.value = prev;
    }
  };

  const renderProfileSelect = () => {
    const entries = midiProfileStore.entries.value;
    const activeId = midiEngine.state.value.activeProfile?.id ?? '';
    profileSelect.replaceChildren();

    for (const entry of entries) {
      const opt = document.createElement('option');
      opt.value = entry.profile.id;
      const suffix =
        entry.source === 'user-override'
          ? ' [OVERRIDE]'
          : entry.source === 'workspace'
            ? ' [WORKSPACE]'
            : '';
      opt.textContent = `${entry.profile.manufacturer} — ${entry.profile.model} (v${entry.profile.version})${suffix}`;
      profileSelect.appendChild(opt);
    }

    if (activeId) {
      profileSelect.value = activeId;
    }
  };

  const renderEngineState = () => {
    const st = midiEngine.state.value;
    statusEl.textContent = st.statusMessage;
    activityEl.textContent = st.lastActivity
      ? `Último evento (${st.lastActivity.deviceName}): ${st.lastActivity.summary}${st.lastActivity.targetId ? ` → ${st.lastActivity.targetId}` : ''}`
      : 'Actividad MIDI: esperando mensajes...';

    portsEl.replaceChildren();
    if (!st.inputs.length) {
      const chip = document.createElement('span');
      chip.className = 'px-2 py-0.5 rounded bg-chassis-900 border border-chassis-700 text-slate-400';
      chip.textContent = st.connected ? '0 dispositivos USB/BLE MIDI conectados' : 'Web MIDI sin conectar';
      portsEl.appendChild(chip);
    } else {
      for (const inp of st.inputs) {
        const chip = document.createElement('span');
        chip.className = 'px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300';
        chip.textContent = `IN: ${inp.name}`;
        portsEl.appendChild(chip);
      }
      for (const out of st.outputs) {
        const chip = document.createElement('span');
        chip.className = 'px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200';
        chip.textContent = `OUT/LED: ${out.name}`;
        portsEl.appendChild(chip);
      }
    }

    const learning = Boolean(st.learnTargetId);
    learnBtn.textContent = learning ? 'CANCELAR LEARN' : 'MIDI LEARN';
    learnBtn.className = learning
      ? 'hw-btn px-2.5 py-1 rounded bg-amber-500/25 border-amber-400 text-amber-200 font-bold animate-pulse'
      : 'hw-btn px-2.5 py-1 rounded text-amber-300 font-bold';

    const src = st.activeProfileSource ?? 'community';
    sourceBadgeEl.textContent =
      src === 'user-override' ? 'OVERRIDE USUARIO' : src === 'workspace' ? 'WORKSPACE' : 'CATÁLOGO COMUNITARIO';
    sourceBadgeEl.className =
      src === 'user-override'
        ? 'px-1.5 py-0.5 rounded font-mono text-[9px] bg-amber-500/20 border border-amber-400/50 text-amber-300'
        : src === 'workspace'
          ? 'px-1.5 py-0.5 rounded font-mono text-[9px] bg-indigo-500/20 border border-indigo-400/50 text-indigo-200'
          : 'px-1.5 py-0.5 rounded font-mono text-[9px] bg-cyan-500/15 border border-cyan-500/40 text-cyan-300';

    restoreBaseBtn.classList.toggle('hidden', !(src === 'user-override' && st.hasCommunityBase));

    const prof = st.activeProfile;
    if (prof) {
      profileSelect.value = prof.id;
      profileNotesEl.textContent =
        prof.notes || `${prof.manufacturer} ${prof.model} · Patrones: ${prof.matchers.deviceNamePatterns.join(', ')}`;
    } else {
      profileNotesEl.textContent = '';
    }

    // Render mappings inspector table
    mappingsTbody.replaceChildren();
    if (!prof || !prof.mappings.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.className = 'px-2.5 py-3 text-slate-500 text-center';
      td.textContent = 'Sin mapeos en este perfil. Usa MIDI Learn para añadir controles.';
      tr.appendChild(td);
      mappingsTbody.appendChild(tr);
      return;
    }

    for (const rule of prof.mappings) {
      const tr = document.createElement('tr');
      tr.className = 'border-b border-chassis-800/80 hover:bg-chassis-900/50';

      const tdLabel = document.createElement('td');
      tdLabel.className = 'px-2.5 py-1.5 text-slate-200';
      tdLabel.textContent = rule.label;

      const tdIn = document.createElement('td');
      tdIn.className = 'px-2.5 py-1.5 text-cyan-300';
      const chStr = rule.input.channel === 'any' ? 'ANY' : `CH${rule.input.channel}`;
      const numStr = rule.input.type === 'pitchbend' ? 'PB' : `${rule.input.type.toUpperCase()} ${rule.input.number ?? 0}`;
      const modeStr = rule.input.mode && rule.input.mode !== 'absolute' ? ` (${rule.input.mode})` : '';
      tdIn.textContent = `${chStr} · ${numStr}${modeStr}`;

      const tdTarget = document.createElement('td');
      tdTarget.className = 'px-2.5 py-1.5 text-amber-300';
      tdTarget.textContent = rule.targetId;

      const tdCurve = document.createElement('td');
      tdCurve.className = 'px-2.5 py-1';
      const curveSel = document.createElement('select');
      curveSel.className = 'bg-chassis-900 border border-chassis-700 rounded px-1 py-0.5 text-[10px] text-slate-200';
      curveSel.setAttribute('aria-label', `Curva para ${rule.label}`);
      for (const c of ['linear', 'log', 'exp'] as const) {
        const o = document.createElement('option');
        o.value = c;
        o.textContent = c.toUpperCase();
        curveSel.appendChild(o);
      }
      curveSel.value = rule.transform?.curve ?? 'linear';
      curveSel.addEventListener('change', () => {
        const nextCurve = curveSel.value as MidiCurveType;
        void midiEngine.updateActiveProfileMappings((list) =>
          list.map((m) =>
            m.id === rule.id ? { ...m, transform: { ...m.transform, curve: nextCurve } } : m,
          ),
        );
      });
      tdCurve.appendChild(curveSel);

      const tdInv = document.createElement('td');
      tdInv.className = 'px-2.5 py-1';
      const invCb = document.createElement('input');
      invCb.type = 'checkbox';
      invCb.checked = Boolean(rule.transform?.invert);
      invCb.setAttribute('aria-label', `Invertir ${rule.label}`);
      invCb.addEventListener('change', () => {
        void midiEngine.updateActiveProfileMappings((list) =>
          list.map((m) =>
            m.id === rule.id ? { ...m, transform: { ...m.transform, invert: invCb.checked } } : m,
          ),
        );
      });
      tdInv.appendChild(invCb);

      const tdAct = document.createElement('td');
      tdAct.className = 'px-2.5 py-1 text-right';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'hw-btn px-1.5 py-0.5 rounded text-[9px] text-rose-300';
      delBtn.textContent = '✕';
      delBtn.title = 'Eliminar mapeo';
      delBtn.addEventListener('click', () => {
        void midiEngine.updateActiveProfileMappings((list) => list.filter((m) => m.id !== rule.id));
      });
      tdAct.appendChild(delBtn);

      tr.append(tdLabel, tdIn, tdTarget, tdCurve, tdInv, tdAct);
      mappingsTbody.appendChild(tr);
    }
  };

  // --- Wire Events ---
  dialog.querySelector('[data-midi-connect]')!.addEventListener('click', () => {
    void midiEngine.connect();
  });

  dialog.querySelector('[data-midi-overlay-btn]')!.addEventListener('click', () => {
    dialog.close();
    callbacks.onToggleMapOverlay(true);
  });

  dialog.querySelector('[data-sim-plug]')!.addEventListener('click', () => {
    const devName = simDeviceSelect.value;
    const matched = midiEngine.simulateDeviceConnect(devName);
    if (matched) {
      showFeedback(`Plug & Play OK: "${devName}" auto-mapeado a "${matched.manufacturer} ${matched.model}".`);
      callbacks.onStatusNotice(`MIDI Plug & Play: ${matched.manufacturer} ${matched.model}`);
    }
  });

  dialog.querySelector('[data-sim-cc]')!.addEventListener('click', () => {
    midiEngine.simulateMidiBytes([0xb0, 74, 100], simDeviceSelect.value);
  });

  dialog.querySelector('[data-sim-note]')!.addEventListener('click', () => {
    midiEngine.simulateMidiBytes([0x99, 43, 110], simDeviceSelect.value);
  });

  profileSelect.addEventListener('change', () => {
    midiEngine.selectProfileById(profileSelect.value);
  });

  restoreBaseBtn.addEventListener('click', () => {
    void midiEngine.restoreActiveProfileToBase().then((ok) => {
      if (ok) showFeedback('Perfil restaurado a la configuración comunitaria base.');
    });
  });

  learnBtn.addEventListener('click', () => {
    if (midiEngine.state.value.learnTargetId) {
      midiEngine.cancelLearn();
    } else {
      midiEngine.startLearn(learnTargetSelect.value);
    }
  });

  dialog.querySelector('[data-export-community]')!.addEventListener('click', () => {
    const prof = midiEngine.state.value.activeProfile;
    if (!prof) return;
    try {
      const jsonText = midiProfileStore.exportValidatedCommunityJson(prof);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${prof.id}.midi-profile.json`;
      a.click();
      URL.revokeObjectURL(url);
      showFeedback(
        `Perfil "${prof.id}.midi-profile.json" validado por JSON Schema y descargado (listo para compartir o PR).`,
      );
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : String(err), true);
    }
  });

  const importInput = dialog.querySelector<HTMLInputElement>('[data-import-profile]')!;
  importInput.addEventListener('change', () => {
    const file = importInput.files?.[0];
    if (!file) return;
    void file
      .text()
      .then((text) => midiProfileStore.importProfileJson(text, 'user-override'))
      .then((prof) => {
        midiEngine.selectProfileById(prof.id);
        showFeedback(`Perfil "${prof.manufacturer} ${prof.model}" validado e importado en Dexie.`);
      })
      .catch((err) => showFeedback(err instanceof Error ? err.message : String(err), true))
      .finally(() => {
        importInput.value = '';
      });
  });

  midiProfileStore.entries.subscribe(() => renderProfileSelect(), true);
  midiEngine.state.subscribe(() => renderEngineState(), true);

  return {
    open() {
      void midiEngine.initCatalog().then(() => {
        refreshLearnTargets();
        renderProfileSelect();
        renderEngineState();
      });
      refreshLearnTargets();
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
