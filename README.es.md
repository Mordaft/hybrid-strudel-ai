# STRUDEL AI // Hybrid Groovebox

> **[English](./README.md)** | **[Español](./README.es.md)**

**STRUDEL AI // Hybrid Groovebox** es una estación de trabajo musical *local-first* de *live coding* en formato PWA, 100% software libre (`AGPL-3.0-or-later`), construida sobre **[Strudel](https://strudel.cc/)** y **Superdough**. Diseñada con estética y ergonomía de *groovebox* hardware física, combina una consola de código multipista con una pantalla TFT interactiva a 60 fps, encoders y faders táctiles bidireccionales, plugins dinámicos DSP y visuales sin compilación, librería de samples offline en IndexedDB (**Dexie.js**), acceso a carpetas locales del sistema de ficheros, motor **Web MIDI universal** con perfiles comunitarios y un **copiloto de IA compatible con OpenAI** cuya clave vive estrictamente en memoria RAM.

---

## Arquitectura y Principios de Diseño

- **Cero Frameworks UI:** TypeScript puro + **Tailwind CSS v4** (`@tailwindcss/vite`), `<dialog>` y `<progress>` nativos, Pointer Events, SVG, Canvas 2D y WebGL2 — sin sobrecarga de Virtual DOM compitiendo con el reloj de Web Audio.
- **Layout Dual Hardware:**
  - **Escritorio / Portátil 16:9 (base `1920×1080`):** Estación de pantalla única a `100dvh` (`overflow: clip`, cero scrollbars exteriores) con escalado proporcional (`clamp(11px, min(0.8333vw, 1.4815vh), 24px)`) desde 1080p hasta 1440p y 4K.
  - **Única Reconfiguración Vertical / Estrecha (`<= 1024px` o formato vertical):** Pila hardware vertical con barra inferior fija de 5 accesos rápidos (`SYNTH | CODE | AI | MIXER | MIDI`).
- **PWA 100% Offline:** Precachea la aplicación completa, kits de percusión offline (`core909`, `core808`) y todos los perfiles MIDI comunitarios mediante Workbox (`vite-plugin-pwa`) para tocar en modo avión real.

---

## Funcionalidades Principales

### 1. Motor de Audio Live-Coding y Consola Stem-Aware (Zona 4)
- **CodeMirror 6** con tema hardware Strudel, parser AST de pistas etiquetadas (`$kick:`, `$bass:`, `$arp:`, `$perc:`, ...), inyección automática de `.orbit(n)` aislados por pista y minimapa en tiempo real.
- **Margen Interactivo por Pista (Stem Gutter):** Medidores VU estéreo L/R a 60 fps por Orbit, botones `M` (Mute), `S` (Solo), `✦` (Mutación IA instantánea) y plegado de código (`▾`/`▸`) alineados con cada bloque.
- **Modulación en Vivo Sin Cortes:** Los macros globales `k1..k8` y los parámetros contextuales `knob("pista.param", valor)` se leen directamente a través de señales `ref()` de Strudel sin re-transpilar ni provocar *stutters*.
- **Telemetría en Tiempo Real:** `AudioWorklet` dedicado para carga DSP (`CPU %`), lectura de memoria/caché, `BPM` (editable + rueda del ratón + `TAP` de 4 pulsaciones), `CYCLE: xx.x / 16`, `SWING %` y selector de tonalidad global `KEY`.

### 2. Pantalla TFT Interactiva a 60 fps y Host de Cartuchos Visuales (Zona 2)
- **Cartucho Base de 4 Vistas (`builtin:tft-groovebox`):**
  - **Osciloscopio:** Disparo por cruce por cero con histéresis y conmutación inmediata `SRC: MASTER / STEM` entre la mezcla Master y el Orbit aislado de la pista enfocada.
  - **Espectrograma FFT Logarítmico:** 28 columnas LED segmentadas con retención de picos (*peak-hold*).
  - **Secuenciador LED de 16 Pasos Interactivo:** Previsualiza los disparos del ciclo en ámbar (`queryArc(0, 1)` incluso antes de pulsar Play), sigue el cabezal en cian y edita `.struct("x ~ ...")` directamente sobre la pista activa mediante clic o teclado (árbol DOM accesible dentro de `<canvas>`).
  - **Matriz FM de 4 Operadores (`OP1`–`OP4`) Bidireccional:** Registra la matriz completa de ruteo FM de Superdough (`fm20`, `fm30`, `fm40`, `fm42`, ...), rota entre 4 algoritmos (`CASCADE`, `DUAL STACK`, `BRANCH`, `PARALLEL`) y permite arrastrar los 8 mini-diales de Ratio e Índice en directo.
- **Cambio de Cartuchos en Caliente y Fault Guard:** Alterna en vivo entre cartuchos `Canvas2D` y `WebGL2` (`SPECTRUM + STEM MATRIX`, `CYBER VECTORSCOPE + RADAR`, `HARMONIC PLASMA WEBGL2` o tus propios scripts) con recreación limpia del contexto `<canvas>` y un *watchdog* (`try/catch` + `>32 ms × 12` frames) que restaura el TFT base sin interrumpir nunca el audio.

### 3. Rack Táctil Bidireccional y Performance Pads Punch-In (Zona 3)
- **8 Encoders Rotatorios SVG:** Arrastre vertical (`Shift` para precisión 5×), rueda del ratón, doble clic para restaurar, soporte de teclado ARIA y 4 bancos contextuales (`MACRO`, `FX`, `FM SYNTH`, `MATRIX`). Al girar un parámetro contextual se inyecta automáticamente `knob("pista.param", val)` en el AST al primer giro.
- **Auto-Mapeo de Plugins DSP:** Al enfocar una pista que utilice un motor DSP personalizado (ej. `.s("acid303")` o `.s("supersaw")`), los encoders de la pestaña de síntesis adoptan automáticamente los parámetros declarados por ese sintetizador.
- **4 Faders Verticales de Orbits (paginación `1-4` / `5-8`):** Ganancia con latencia de 0 ms, Mute, Solo y VU por pista.
- **`AudioWorklet` de Beat-Repeat y Stutter Sincronizado al BPM:** Pads momentáneos de directo (`ROLL 1/16`, `ROLL 1/8`, `STUT 1/32`, `TRIP 1/24`) intercalados en el bus Master.

### 4. Librería de Samples en Dexie.js, Workspace Local y Plugins Zero-Build (`LIB`)
- **Gestor Asíncrono de Bancos de Samples y 125 SoundFonts General MIDI (`src/storage/sampleBankManager.ts`, `src/audio/soundfontsBridge.ts`):**
  - Descarga bancos remotos desde URLs `strudel.json`, atajos `github:usuario/repo[/rama]` o archivos `.zip` (`fflate`), o arrastra y suelta ficheros locales (`.wav`, `.mp3`, `.ogg`, `.flac`, `.webm`) hacia IndexedDB.
  - Packs procedimentales offline integrados (`core909` + instalación en 1 clic de `core808`), caché LRU de `AudioBuffer` con disparo síncrono en caliente, preescucha en 1 clic (`▶ bd`, `▶ cb`) y control de cuota `navigator.storage.persist()`.
  - Catálogo completo General MIDI de **`@strudel/soundfonts`** (**125 instrumentos `gm_*`** con variaciones `.n()` + `loadSoundfont()` para archivos `.sf2`), explorables por familia en **LIB → SOUNDFONTS (GM)**, disponibles en el autocompletado de CodeMirror 6 y en la IA, y cacheados automáticamente offline vía Workbox `CacheFirst` tras su primera reproducción.
- **Workspace en Sistema de Ficheros Local (`src/workspace/workspaceManager.ts`):**
  - Abre cualquier carpeta local con **File System Access API** (`showDirectoryPicker`), guarda el *handle* en Dexie para reconexión en 1 clic, indexa automáticamente `samples/`, `presets/`, `midi-profiles/`, `plugins/dsp/` y `plugins/visuals/`, inicializa la estructura con plugins de ejemplo y soporta recarga en caliente (`↻ RESCAN` + `FileSystemObserver` progresivo).
  - Fallback universal (`<input webkitdirectory>` + exportación del workspace en `.zip`) para Firefox y Safari.
- **Runtime de Plugins Dinámicos Sin Compilación (`src/plugins/`):**
  - Inyecta módulos ES estándar (`.js`/`.mjs`) mediante `Blob` URLs con soporte opcional para `.worklet.js` (`audioWorklet.addModule`) y binarios `.wasm` (`WebAssembly.compile`), sin pasos de compilación.
  - **Motores DSP (`type: 'dsp-synth'`):** Se registran vía `registerSound`, crean controles propios en Strudel (`.detune()`, `.spread()`, `.subosc()`, `.accent()`), se auto-mapean al Rack Zona 3 y operan protegidos por Fault Guard.
  - **3 Plugins de Ejemplo Listos para Usar** en [`examples/plugins/`](./examples/plugins/):
    - [`examples/plugins/dsp/supersaw-unison.js`](./examples/plugins/dsp/supersaw-unison.js) — Sintetizador DSP SuperSaw de 5 voces en estéreo + sub-oscilador (`.s("supersaw")`).
    - [`examples/plugins/visuals/cyber-vectorscope.js`](./examples/plugins/visuals/cyber-vectorscope.js) — Vectorscopio de fase Lissajous X/Y + radar polar de 16 pasos (`canvas2d`).
    - [`examples/plugins/visuals/plasma-shader.webgl2.js`](./examples/plugins/visuals/plasma-shader.webgl2.js) — Cartucho shader GLSL ES 3.0 reactivo al audio (`webgl2`).

### 5. Copiloto IA OpenAI-Compatible, WebLLM (WebGPU) y Comparador A/B en Directo
- **Cliente Universal `/v1/chat/completions`:** Presets de 1 clic para **LM Studio**, **Ollama**, **llama.cpp**, **OpenAI (BYOK)**, **OpenRouter (BYOK)**, motor opcional **WebLLM (WebGPU)** 100% en navegador (carga diferida bajo demanda, 0 bytes en el bundle inicial) y **Mutador Algorítmico Local de 0 MB**.
- **Inyección Dinámica de Contexto:** Envía automáticamente al modelo tu `BPM`, `KEY`, `SWING`, pistas/orbits actuales, todos los bancos de samples instalados en Dexie/Workspace con sus nombres reales de sonidos y todos los plugins DSP activos con sus parámetros propios.
- **Validación en 3 Fases + Auto-Reparación + Formato Multilínea:** Bloquea sintaxis de TidalCycles y alias inválidos (`d1 $`, `$x =`, `.feedback()`, `hc`/`ho`), transpila con `@strudel/transpiler`, ejecuta `queryArc(0, 1)` en seco, realiza 1 pasada silenciosa de auto-reparación si hay error y formatea cada bloque en varias líneas indentadas (`\n  .metodo(...)`).
- **Comparador A/B No Destructivo en Vivo:** Alterna en caliente entre `A: ORIGINAL` y `B: IA` mientras suena la música y decide con `ACEPTAR B` o `DESCARTAR (A)`.

### 6. Web MIDI Universal, Perfiles Comunitarios y Grabación Master (`MIDI`, `● REC`, `PROJ`)
- **Motor Web MIDI Universal:** Soporta CC de 7 y 14 bits, los 3 modos de encoders relativos (`rel-twos-comp`, `rel-binary-offset`, `rel-sign-bit`), Note `toggle`/`momentary`, PitchBend, entrada de notas cuantizada a la tonalidad global `KEY`, feedback LED y destinos automáticos para cada parámetro de plugin DSP activo.
- **Catálogo Comunitario Plug & Play (`public/midi-profiles/`):** 6 perfiles validados por esquema listos para usar (**M-VAVE SMK-25**, **M-VAVE SMC-Mixer / FM-1**, **Akai MPK mini Mk3**, **Arturia MiniLab 3**, **Novation Launch Control XL** y **Plantilla Genérica 8 Knobs + 4 Faders**) con resolución en 3 niveles (`workspace/midi-profiles/` → override usuario en Dexie → catálogo comunitario), overlay visual **`MIDI MAP` (Learn)**, inspector de curvas/inversión, restauración del perfil base y botón **Exportar para la comunidad** (`.midi-profile.json`). Consulta [`CONTRIBUTING_MIDI.md`](./CONTRIBUTING_MIDI.md).
- **Proyectos y Grabador Master:** Guarda y recupera sesiones completas en Dexie (código, BPM, escala, swing y estado de los controles), exporta presets `.strudel.js` a disco y graba el bus Master directamente en **`.WAV` estéreo 16-bit PCM sin pérdida** (mediante `AudioWorklet`) o **`.WEBM` (Opus)**.

---

## Inicio Rápido

### Requisitos
- **Node.js** `>= 20` (verificado en Node `22.x`)
- **pnpm** `>= 9`

### Instalación y Ejecución

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:5173/` en Chrome, Edge o cualquier navegador moderno basado en Chromium/Firefox.

### Comandos Disponibles

```bash
pnpm run dev        # Inicia el servidor local de desarrollo Vite
pnpm run typecheck  # Comprobación estricta de tipos TypeScript (tsc --noEmit)
pnpm run test       # Ejecuta la suite de tests Vitest (42 tests de Fases 0 a 6)
pnpm run build      # Typecheck + build PWA de producción (genera dist/sw.js)
pnpm run preview    # Previsualiza el build PWA de producción en el puerto 4173
```

---

## Configuración de IA Local (CORS)

Para conectar un servidor local compatible con OpenAI sin claves API:

- **LM Studio (`http://localhost:1234/v1`):** En *Local Server → Settings*, activa **Enable CORS**.
- **Ollama (`http://localhost:11434/v1`):**
  - Windows PowerShell: `$env:OLLAMA_ORIGINS="*"; ollama serve`
  - macOS / Linux: `OLLAMA_ORIGINS="*" ollama serve`
- **llama.cpp (`http://localhost:8080/v1`):** `llama-server -m modelo.gguf --port 8080 --cors-allow-origin "*"`

---

## Seguridad y Privacidad (BYOK Efímero)

- Cualquier clave API introducida para proveedores cloud compatibles con OpenAI se guarda **exclusivamente en un closure privado en memoria RAM** ([`src/ai/sessionCredentials.ts`](./src/ai/sessionCredentials.ts)).
- Las claves **nunca** se persisten en `localStorage`, `sessionStorage`, `IndexedDB`, cookies ni URLs, **nunca** se exponen en `window` ni a plugins dinámicos, se redactan automáticamente de errores y diagnósticos (`redactSecrets`) y se destruyen al recargar o cerrar la pestaña (`pagehide` / `beforeunload`).

---

## Estructura de Carpeta Workspace

Al vincular una carpeta local desde **LIB → WORKSPACE LOCAL** (o pulsar *Inicializar + Ejemplos*), STRUDEL AI indexa automáticamente:

```text
mi-workspace/
├── samples/
│   └── analog-kit/              # Montado como .bank("analog-kit")
│       ├── bd/ (kick1.wav)
│       └── sd/ (snare.wav)
├── presets/
│   └── groovebox-starter.strudel.js
├── midi-profiles/
│   └── mi-controlador.midi-profile.json
└── plugins/
    ├── dsp/                     # Sintes ESM sin compilación (+ opcional .worklet.js / .wasm)
    │   └── supersaw-unison.js
    └── visuals/                 # Cartuchos TFT Canvas2D / WebGL2 sin compilación
        ├── cyber-vectorscope.js
        └── plasma-shader.webgl2.js
```

---

## Estructura del Repositorio

```text
strudel-ai/
├── examples/plugins/            # Plugins de ejemplo DSP y Visuales sin compilación
├── public/midi-profiles/        # 6 perfiles Web MIDI comunitarios precacheados offline
├── schemas/                     # JSON Schema para validar .midi-profile.json
├── src/
│   ├── ai/                      # Cliente OpenAI-compat, claves RAM, WebLLM, validador AST, mutador
│   ├── audio/                   # Motor Strudel, OrbitMixer, sampleBridge, AudioWorklets, grabador WAV/WebM
│   ├── editor/                  # Consola CodeMirror 6, parser AST, codePatcher, gutter VU, minimapa
│   ├── midi/                    # Motor Web MIDI universal, targetRegistry, profileStore (3 niveles)
│   ├── plugins/                 # Cargador ESM/Worklet/WASM por Blob, host DSP, cartuchos TFT
│   ├── rack/                    # RotaryEncoder SVG, ChannelFader, PerfPad, RackController
│   ├── state/                   # Signals sin dependencias, ControlBus, appStore
│   ├── storage/                 # Base de datos Dexie, caché LRU, sampleBankManager, projectManager
│   ├── tft/                     # Host TFT High-DPI + Fault Guard, Scope, FFT, 16-Step, FM 4-Op
│   ├── ui/                      # TransportBar, AiPromptBar (A/B), Ajustes, Librería, MIDI, Proyectos
│   ├── workspace/               # Escáner File System Access API, FileSystemObserver, fallback webkitdirectory
│   └── __tests__/               # Suites Vitest cubriendo Fases 0 a 6 (42 tests)
├── CONTRIBUTING_MIDI.md         # Guía para compartir perfiles MIDI con la comunidad
└── LICENSE                      # GNU AGPL-3.0-or-later
```

---

## Créditos y Atribución

Este proyecto se apoya directamente en el trabajo extraordinario de la comunidad open-source de *live coding* y audio web:

- **[Strudel](https://strudel.cc/)** (`@strudel/core`, `@strudel/mini`, `@strudel/tonal`, `@strudel/transpiler`, `@strudel/webaudio`, `@strudel/soundfonts`) — creado por **Felix Roos** y la comunidad de contribuidores de Strudel (`AGPL-3.0-or-later`).
- **[Superdough](https://codeberg.org/uzu/strudel)** — motor de síntesis Web Audio, FM multi-operador y sampling de Strudel (`AGPL-3.0-or-later`).
- **[TidalCycles](https://tidalcycles.org/)** — lenguaje original de patrones algorítmicos creado por **Alex McLean** y colaboradores.
- **[CodeMirror 6](https://codemirror.net/)** — motor de edición de código creado por **Marijn Haverbeke** (`MIT`).
- **[Dexie.js](https://dexie.org/)** — capa asíncrona minimalista para IndexedDB (`Apache-2.0`).
- **[fflate](https://github.com/101arrowz/fflate)** — compresión/descompresión `.zip` en JS puro (`MIT`) y **[Tailwind CSS](https://tailwindcss.com/)** (`MIT`).
- Bancos de samples abiertos de la comunidad (`tidal-drum-machines`, `Dirt-Samples`, `dough-samples`).

---

## Licencia

Distribuido bajo licencia **GNU Affero General Public License v3.0 o posterior (`AGPL-3.0-or-later`)** para garantizar total compatibilidad *copyleft* con `@strudel/*` y `superdough`. Consulta el texto completo en [`LICENSE`](./LICENSE).
