# STRUDEL AI // Hybrid Groovebox

> **[English](./README.md)** | **[Español](./README.es.md)**

**STRUDEL AI // Hybrid Groovebox** is a local-first, 100% open-source (`AGPL-3.0-or-later`) live-coding musical workstation and PWA built on **[Strudel](https://strudel.cc/)** and **Superdough**. Designed to feel like a dedicated hardware groovebox, it pairs a stem-aware live code console with a 60 fps interactive TFT display, bidirectional tactile encoders & faders, zero-build dynamic DSP/Visual plugins, an offline IndexedDB (**Dexie.js**) sample library, local filesystem workspace access, universal **Web MIDI** with community controller profiles, and an **OpenAI-compatible AI co-pilot** whose API keys live strictly in session RAM.

---

## Core Architecture & Design Principles

- **Zero UI Frameworks:** Pure TypeScript + **Tailwind CSS v4** (`@tailwindcss/vite`), native HTML5 `<dialog>`, `<progress>`, Pointer Events, SVG, Canvas 2D, and WebGL2 — zero virtual DOM overhead competing with Web Audio scheduling.
- **Dual-Layout Hardware Shell:**
  - **Primary 16:9 Desktop/Laptop (`1920×1080` baseline):** Fixed `100dvh` workstation (`overflow: clip`, zero outer scrollbars) proportionally scaled (`clamp(11px, min(0.8333vw, 1.4815vh), 24px)`) from 1080p up to 1440p and 4K.
  - **Single Vertical/Narrow Reconfiguration (`<= 1024px` or portrait):** Clean stacked hardware rack with a fixed 5-tab quick navigation bar (`SYNTH | CODE | AI | MIXER | MIDI`).
- **Offline-First PWA:** Pre-caches the full app shell, procedural offline drum kits (`core909`, `core808`), and all bundled community MIDI profiles via Workbox (`vite-plugin-pwa`) for genuine airplane-mode performance.

---

## Features

### 1. Live-Coding Audio Engine & Stem-Aware Console (Zone 4)
- **CodeMirror 6** editor with custom Strudel theme, AST stem parser (`$kick:`, `$bass:`, `$arp:`, `$perc:`, ...), automatic `.orbit(n)` isolation per track, and live minimap.
- **Custom Stem Gutter:** Per-orbit stereo L/R VU meters at 60 fps, `M` (Mute), `S` (Solo), `✦` (Instant AI Mutate), and collapsible code folding (`▾`/`▸`) aligned directly to each labeled track.
- **Zero-Glitch Live Modulation:** Global `k1..k8` macros and contextual `knob("stem.param", fallback)` references read directly via Strudel `ref()` signals without re-evaluating or stuttering the scheduler.
- **Real-Time Telemetry:** Dedicated `AudioWorklet` DSP load meter (`CPU %`), memory/cache readout, `BPM` (editable + scroll wheel + 4-tap `TAP`), `CYCLE: xx.x / 16`, `SWING %`, and global `KEY` scale selector.

### 2. Interactive 60 fps TFT Display & Visual Cartridge Host (Zone 2)
- **Built-in 4-View Groovebox Cartridge (`builtin:tft-groovebox`):**
  - **Oscilloscope:** Hysteresis zero-crossing trigger with instant `SRC: MASTER / STEM` switching to inspect either the Master bus or the currently focused stem's isolated Orbit.
  - **Logarithmic FFT Spectrogram:** 28 segmented LED columns with peak-hold caps.
  - **Clickable 16-Step Hardware LED Sequencer:** Previews dry-run cycle triggers (`queryArc(0, 1)`) in amber even before pressing Play, tracks the live playhead in cyan, and writes `.struct("x ~ ...")` directly into the focused stem on click or keyboard activation (accessible HTML5 Canvas fallback DOM).
  - **Bidirectional 4-Operator FM Matrix (`OP1`–`OP4`):** Registers Superdough's full 4-op FM routing matrix (`fm20`, `fm30`, `fm40`, `fm42`, ...), cycles between 4 algorithms (`CASCADE`, `DUAL STACK`, `BRANCH`, `PARALLEL`), and supports dragging all 8 ratio/index mini-dials live.
- **Hot-Swappable Visual Cartridges & Fault Guard:** Switch live between `Canvas2D` and `WebGL2` cartridges (`SPECTRUM + STEM MATRIX`, `CYBER VECTORSCOPE + RADAR`, `HARMONIC PLASMA WEBGL2`, or your own scripts) with automatic `<canvas>` context recreation and a circuit-breaker watchdog (`try/catch` + `>32ms × 12` frames) that restores the base TFT without ever interrupting audio.

### 3. Bidirectional Tactile Control Rack & Punch-In FX (Zone 3)
- **8 SVG Rotary Encoders:** Vertical drag (`Shift` for 5× fine control), mouse wheel, double-click reset, keyboard ARIA slider support, and 4 contextual banks (`MACRO`, `FX`, `FM SYNTH`, `MATRIX`). Turning a contextual parameter automatically injects `knob("stem.param", val)` into the AST on first gesture.
- **Automatic DSP Plugin Mapping:** Focusing a stem that uses a custom DSP synth plugin (e.g., `.s("acid303")` or `.s("supersaw")`) automatically maps that synth's declared parameters onto the synthesis tab encoders.
- **4 Vertical Orbit Faders (`1-4` / `5-8` paging):** 0 ms gain, Mute, Solo, and live per-orbit VU meters.
- **BPM-Synced Beat-Repeat & Stutter `AudioWorklet`:** Momentary punch-in performance pads (`ROLL 1/16`, `ROLL 1/8`, `STUT 1/32`, `TRIP 1/24`) spliced directly across the Master bus.

### 4. Dexie.js Sample Library, Local Workspace & Zero-Build Plugins (`LIB`)
- **Asynchronous Sample Bank Manager & 125 General MIDI SoundFonts (`src/storage/sampleBankManager.ts`, `src/audio/soundfontsBridge.ts`):**
  - Download remote banks from `strudel.json` URLs, `github:owner/repo[/branch]` shorthands, or `.zip` archives (`fflate`), or drag & drop local audio files (`.wav`, `.mp3`, `.ogg`, `.flac`, `.webm`) directly into IndexedDB.
  - Built-in procedural offline packs (`core909` + 1-click `core808`), LRU `AudioBuffer` decoding cache with synchronous hot-path triggering, 1-click sample auditioning (`▶ bd`, `▶ cb`), and `navigator.storage.persist()` quota control.
  - Full **`@strudel/soundfonts`** General MIDI catalog (**125 `gm_*` instruments** with `.n()` variations + `loadSoundfont()` for custom `.sf2` files), searchable by family in **LIB → SOUNDFONTS (GM)**, wired into CodeMirror 6 autocomplete and AI prompts, and automatically cached offline via Workbox `CacheFirst` after first playback.
- **Local Filesystem Workspace (`src/workspace/workspaceManager.ts`):**
  - Open any local folder via the **File System Access API** (`showDirectoryPicker`), persist the handle in Dexie for 1-click reconnect, auto-index `samples/`, `presets/`, `midi-profiles/`, `plugins/dsp/`, and `plugins/visuals/`, scaffold folders + examples in 1 click, and hot-reload edits (`↻ RESCAN` + progressive `FileSystemObserver`).
  - Universal fallback (`<input webkitdirectory>` + `.zip` workspace export) for Firefox/Safari.
- **Zero-Build Dynamic Plugin Runtime (`src/plugins/`):**
  - Inject standard ES Modules (`.js`/`.mjs`) via `Blob` URLs with optional sibling `.worklet.js` (`audioWorklet.addModule`) and `.wasm` (`WebAssembly.compile`) — zero build step required.
  - **DSP Synth Plugins (`type: 'dsp-synth'`):** Register via Superdough `registerSound`, expose custom Strudel controls (`.detune()`, `.spread()`, `.subosc()`, `.accent()`), auto-map to the Zone 3 Rack, and run behind a DSP Fault Guard.
  - **3 Ready-to-Use Example Plugins** in [`examples/plugins/`](./examples/plugins/):
    - [`examples/plugins/dsp/supersaw-unison.js`](./examples/plugins/dsp/supersaw-unison.js) — 5-voice stereo unison SuperSaw + sub-oscillator DSP synth (`.s("supersaw")`).
    - [`examples/plugins/visuals/cyber-vectorscope.js`](./examples/plugins/visuals/cyber-vectorscope.js) — Lissajous X/Y phase vectorscope + 16-step polar beat radar (`canvas2d`).
    - [`examples/plugins/visuals/plasma-shader.webgl2.js`](./examples/plugins/visuals/plasma-shader.webgl2.js) — Audio-reactive GLSL ES 3.0 shader cartridge (`webgl2`).

### 5. OpenAI-Compatible AI Co-Pilot, WebLLM (WebGPU) & Live A/B Audition
- **Universal `/v1/chat/completions` Client:** 1-click presets for **LM Studio**, **Ollama**, **llama.cpp**, **OpenAI (BYOK)**, **OpenRouter (BYOK)**, optional in-browser **WebLLM (WebGPU)** (lazy-loaded on demand, 0 bytes upfront), and a **0 MB Algorithmic Local Mutator**.
- **Dynamic Context Injection:** Automatically tells the LLM your current `BPM`, `KEY`, `SWING`, active stems/orbits, every installed Dexie/Workspace sample bank with its actual sound names, and every active custom DSP synth plugin with its custom parameters.
- **3-Stage Validation + Auto-Repair + Multi-Line Formatting:** Rejects TidalCycles/invalid aliases (`d1 $`, `$x =`, `.feedback()`, `hc`/`ho`), transpiles via `@strudel/transpiler`, dry-runs `queryArc(0, 1)`, performs 1 silent self-repair pass on error, and formats every block cleanly across indented lines (`\n  .method(...)`).
- **Live Non-Destructive A/B Audition Bar:** Toggle instantaneously between `A: ORIGINAL` and `B: IA` while the groove keeps playing, then click `ACEPTAR B` or `DESCARTAR (A)`.

### 6. Universal Web MIDI, Community Profiles & Master Audio Export (`MIDI`, `● REC`, `PROJ`)
- **Universal Web MIDI Engine:** Supports 7-bit & 14-bit CC, all 3 relative encoder protocols (`rel-twos-comp`, `rel-binary-offset`, `rel-sign-bit`), Note `toggle`/`momentary`, PitchBend, scale-quantized live Note Input, LED output feedback, and automatic targets for every active DSP plugin parameter.
- **Plug & Play Community Catalog (`public/midi-profiles/`):** 6 built-in schema-validated profiles (**M-VAVE SMK-25**, **M-VAVE SMC-Mixer / FM-1**, **Akai MPK mini Mk3**, **Arturia MiniLab 3**, **Novation Launch Control XL**, and **Generic 8-Knob + 4-Fader**) with 3-level resolution (`workspace/midi-profiles/` → Dexie user override → community base), visual `MIDI MAP` Learn overlay, curve/invert inspector, 1-click restore base, and schema-validated **Export for Community** (`.midi-profile.json`). See [`CONTRIBUTING_MIDI.md`](./CONTRIBUTING_MIDI.md).
- **Projects & Master Recorder:** Save/load full sessions in Dexie (code, BPM, key, swing, and all live `ControlBus` knobs), export `.strudel.js` presets to disk, and record the Master bus directly to **lossless 16-bit stereo `.WAV`** (via `AudioWorklet`) or **`.WEBM` (Opus)**.

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20` (tested on Node `22.x`)
- **pnpm** `>= 9`

### Install & Run

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173/` in Chrome, Edge, or any modern Chromium/Firefox browser.

### Scripts

```bash
pnpm run dev        # Start local Vite dev server
pnpm run typecheck  # Run strict TypeScript check (tsc --noEmit)
pnpm run test       # Run Vitest unit suite (42 tests across Phases 0-6)
pnpm run build      # Typecheck + production PWA bundle (emits dist/sw.js)
pnpm run preview    # Preview production PWA build locally on port 4173
```

---

## Local AI Setup (CORS)

To connect a local OpenAI-compatible server without API keys:

- **LM Studio (`http://localhost:1234/v1`):** Open *Local Server → Settings* and enable **CORS**.
- **Ollama (`http://localhost:11434/v1`):**
  - Windows PowerShell: `$env:OLLAMA_ORIGINS="*"; ollama serve`
  - macOS / Linux: `OLLAMA_ORIGINS="*" ollama serve`
- **llama.cpp (`http://localhost:8080/v1`):** `llama-server -m model.gguf --port 8080 --cors-allow-origin "*"`

---

## Security & Privacy (Ephemeral BYOK)

- Any API key entered for cloud OpenAI-compatible providers is stored **exclusively inside an in-memory RAM closure** ([`src/ai/sessionCredentials.ts`](./src/ai/sessionCredentials.ts)).
- Keys are **never** written to `localStorage`, `sessionStorage`, `IndexedDB`, cookies, or URLs, are **never** exposed to `window` or dynamic plugins, are automatically redacted from error/diagnostic logs (`redactSecrets`), and are wiped on `pagehide` / `beforeunload`.

---

## Workspace Folder Structure

When you link a local folder via **LIB → WORKSPACE LOCAL** (or click *Initialize + Examples*), STRUDEL AI automatically indexes:

```text
my-workspace/
├── samples/
│   └── analog-kit/              # Mounted as .bank("analog-kit")
│       ├── bd/ (kick1.wav)
│       └── sd/ (snare.wav)
├── presets/
│   └── groovebox-starter.strudel.js
├── midi-profiles/
│   └── my-controller.midi-profile.json
└── plugins/
    ├── dsp/                     # Zero-build ESM synths (+ optional .worklet.js / .wasm)
    │   └── supersaw-unison.js
    └── visuals/                 # Zero-build Canvas2D / WebGL2 TFT cartridges
        ├── cyber-vectorscope.js
        └── plasma-shader.webgl2.js
```

---

## Project Structure

```text
strudel-ai/
├── examples/plugins/            # Ready-to-use zero-build DSP & Visual plugin examples
├── public/midi-profiles/        # 6 offline-precached community Web MIDI profiles
├── schemas/                     # JSON Schema for .midi-profile.json validation
├── src/
│   ├── ai/                      # OpenAI-compat client, RAM credentials, WebLLM, AST validator, mutator
│   ├── audio/                   # Strudel engine, OrbitMixer, sampleBridge, AudioWorklets, Master WAV/WebM recorder
│   ├── editor/                  # CodeMirror 6 console, AST stem parser, codePatcher, gutter VU, minimap
│   ├── midi/                    # Universal Web MIDI engine, targetRegistry, 3-level profileStore
│   ├── plugins/                 # Zero-build Blob ESM/Worklet/WASM loader, DSP host, built-in TFT cartridges
│   ├── rack/                    # Pure SVG RotaryEncoder, ChannelFader, PerfPad, RackController
│   ├── state/                   # Zero-dependency Signals, ControlBus, appStore
│   ├── storage/                 # Dexie DB, LRU AudioBufferCache, sampleBankManager, projectManager
│   ├── tft/                     # High-DPI TFT host + Fault Guard, Scope, FFT, 16-Step, 4-Op FM
│   ├── ui/                      # TransportBar, AiPromptBar (A/B), Settings, Library, MIDI, Projects dialogs
│   ├── workspace/               # File System Access API scanner, FileSystemObserver, webkitdirectory fallback
│   └── __tests__/               # Vitest unit suites covering Phases 0 through 6 (42 tests)
├── CONTRIBUTING_MIDI.md         # Guide for sharing community MIDI controller profiles
└── LICENSE                      # GNU AGPL-3.0-or-later
```

---

## Credits & Attribution

STRUDEL AI // Hybrid Groovebox stands on the shoulders of the open-source live-coding and web audio community:

- **[Strudel](https://strudel.cc/)** (`@strudel/core`, `@strudel/mini`, `@strudel/tonal`, `@strudel/transpiler`, `@strudel/webaudio`, `@strudel/soundfonts`) — created by **Felix Roos** and the Strudel contributors (`AGPL-3.0-or-later`).
- **[Superdough](https://codeberg.org/uzu/strudel)** — Strudel's Web Audio synthesis, multi-operator FM, and sampling engine (`AGPL-3.0-or-later`).
- **[TidalCycles](https://tidalcycles.org/)** — original algorithmic pattern language created by **Alex McLean** and contributors.
- **[CodeMirror 6](https://codemirror.net/)** — extensible code editor by **Marijn Haverbeke** (`MIT`).
- **[Dexie.js](https://dexie.org/)** — minimalist asynchronous IndexedDB wrapper (`Apache-2.0`).
- **[fflate](https://github.com/101arrowz/fflate)** — fast pure-JS `.zip` compression/decompression (`MIT`) and **[Tailwind CSS](https://tailwindcss.com/)** (`MIT`).
- Community open sample collections (`tidal-drum-machines`, `Dirt-Samples`, `dough-samples`).

---

## License

Licensed under the **GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)** to preserve full copyleft compatibility with `@strudel/*` and `superdough`. See [`LICENSE`](./LICENSE) for the full license text.
