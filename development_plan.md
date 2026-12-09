# Plan de Desarrollo: STRUDEL AI // Hybrid Groovebox

Arquitectura definitiva, análisis técnico y hoja de ruta por fases para evolucionar Strudel REPL hacia una PWA/SPA modular estilo groovebox física con IA local/BYOK, **cero frameworks UI**, **workspace en sistema de ficheros local**, **librería de samples en IndexedDB (Dexie)**, **plugins dinámicos sin compilación (DSP + Cartuchos Visuales)** y soporte universal Web MIDI.

## Maquetas de Referencia (Horizontal 16:9 y Reordenamiento Vertical)

````carousel
![Layout principal Desktop 16:9 (1080p escalable)](C:/Users/alvar/.gemini/antigravity/brain/16de748d-c8fc-41ee-bd93-6de4df2d09b6/.user_uploaded/media_1796724158295_e9b9a77a.jpg)
<!-- slide -->
![Layout alternativo vertical / pantalla estrecha](C:/Users/alvar/.gemini/antigravity/brain/16de748d-c8fc-41ee-bd93-6de4df2d09b6/.user_uploaded/media_1796725102007_349a67f1.jpg)
````

---

## 1. Decisiones de Arquitectura Cerradas

| Área | Decisión Confirmada | Implicación de Ingeniería |
| :--- | :--- | :--- |
| **Stack UI** | **Cero frameworks UI** — TypeScript puro + **Tailwind CSS v4** | DOM nativo, clases/módulos encapsulados, Canvas 2D/WebGL2 y SVG directo. Cero overhead de Virtual DOM, bundle mínimo y 60 fps reales en knobs/VU/TFT. |
| **IA (Local + BYOK)** | **API compatible con OpenAI (`/v1/chat/completions`)** para servidores locales (Ollama, LM Studio, llama.cpp, vLLM) o cloud con clave propia + **WebLLM opcional** | La API Key vive **exclusivamente en memoria RAM de la sesión** (closure privado); nunca se persiste en `localStorage`, `sessionStorage`, IndexedDB ni cookies. Se destruye al recargar o cerrar. |
| **Layout y Escala** | **Desktop/Laptop 16:9** (base `1920×1080`, re-escalado vectorial a 1440p/4K) + **un único reordenamiento vertical** | Escalado proporcional vía `font-size: clamp(11px, min(0.8333vw, 1.4815vh), 24px)` en `100vw × 100dvh`; un único breakpoint (`max-width: 1024px` o `max-aspect-ratio: 11/10`) aplica el diseño vertical con barra `SYNTH / CODE / AI / MIXER / MIDI`. |
| **Samples + DB** | **Carga local / descarga desde internet** + almacenamiento asíncrono en **IndexedDB con Dexie.js** | Almacenamiento de audio comprimido (`Blob`/`ArrayBuffer`) en Dexie + caché LRU de `AudioBuffer` decodificados bajo demanda; gestión de cuota (`navigator.storage.persist()`). |
| **Workspace Local** | **Acceso al sistema de ficheros local** (`File System Access API`) | Carpeta de workspace propia con `samples/`, `presets/`, `plugins/dsp/`, `plugins/visuals/` y `workspace.json`; `FileSystemDirectoryHandle` persistido en Dexie con reconexión en 1 clic y fallback para navegadores sin FSA. |
| **Plugins Dinámicos** | **Inyección en caliente sin compilación** de 2 tipos: **Motores DSP/Sintetizadores** y **Cartuchos Visuales** | Carga dinámica vía **ES Modules nativos + `Blob` URLs** (`import()` y `audioWorklet.addModule()`), soporte opcional `.wasm`, auto-mapeo de parámetros al Rack Zona 3 y aislamiento de fallos (*Fault Guard*). |
| **Web MIDI** | **Modelo genérico universal + catálogo de perfiles comunitarios preconfigurados** | Abstracción independiente de marca (CC 7/14-bit absoluto y relativo, Note On/Off toggle/momentary, PitchBend, Program Change), MIDI Learn visual, autodetección por `matchers`, esquema versionado `.midi-profile.json` con JSON Schema y exportación lista para compartir en comunidad. |
| **Licencia y Créditos** | **100% Open Source bajo GNU AGPL-3.0-or-later** | Compatibilidad total con `@strudel/*` y `superdough`. Atribución explícita en `LICENSE`, `README.md` y modal *"Créditos"* a los creadores de Strudel, Superdough y TidalCycles. |

---

## 2. Hallazgos Técnicos Críticos y Soluciones

### 2.1. Blindaje contra alucinaciones de sintaxis Strudel
Incluso las maquetas visuales contienen sintaxis que fallaría en Strudel real (`$kick = ...` en vez de `$kick:`, `.bank("tr909")` en vez de `"RolandTR909"`, `.s("fm:synth")` en vez de `.s("sine").fm(...).fmh(...)`, `.feedback()` en vez de `.delayfeedback()`, `.` en vez de `~` para silencios y `hc`/`ho` en vez de `hh`/`oh`).

> [!IMPORTANT]
> Cualquier salida de IA pasa obligatoriamente por un **pipeline de validación en 3 etapas** antes de modificar el editor o el audio:
> 1. **Salida estructurada** (negociación `json_schema` → `json_object` → extractor tolerante).
> 2. **Transpilación AST** con `@strudel/transpiler` verificando sintaxis, bancos cargados y plugins DSP activos.
> 3. **Dry-run aislado** (`pattern.queryArc(0, 1)`): si lanza error, ejecuta **1 auto-reparación silenciosa** reenviando el error exacto; si vuelve a fallar, notifica sin detener jamás el audio en reproducción.

### 2.2. Puente de Control en Dos Capas (Cero stutter + 0 ms continuos)
`ref()` evita re-evaluar el código, pero Strudel evalúa eventos (*haps*) con *lookahead* (~100–200 ms) al disparo de cada nota. Combinamos dos capas:
1. **Capa Bus / Orbit (Web Audio nativo, 0 ms continuo):** Inyección transparente de `.orbit(N)` por bloque `$pista:` + *Channel Strip* por orbit (`GainNode` + `AnalyserNode`) vía `getSuperdoughAudioController()` → **faders continuos 0 ms**, **Mute/Solo instantáneos**, **VU meters reales por stem** y **punch-in FX (`ROLL` / `STUTTER`)**.
2. **Capa Señal / `ref()` (síntesis y patrones):** `ControlBus` (`Float32Array` + mapa tipado sin GC) conectado a Strudel mediante `ref()` para los 8 encoders contextuales (tanto de Superdough como de plugins DSP). El texto solo sincroniza el valor por defecto en `pointerup`.

### 2.3. FM Multi-Operador Real en Superdough (`OP1`–`OP4`)
Superdough soporta nativamente FM multi-operador y matriz (`fm`, `fm2..fm8`, `fm13`, `fm24`, `fmh`, `fmattack`, `fmdecay`, `fmsustain`, `fmenv`). El cartucho TFT por defecto refleja y controla directamente estos operadores.

### 2.4. Aislamiento de Seguridad en Plugins Dinámicos
Los plugins `.js` cargados desde el workspace del usuario ejecutan en el origen local de la app (modelo de confianza similar a VST/Obsidian). Para proteger sesiones con BYOK y evitar cuelgues en directo:
- **Aislamiento de credenciales:** `sessionCredentials.ts` mantiene la API Key en un closure privado no exportado a `window` ni al contexto de plugins; ningún plugin puede leerla.
- **Fault Guard / Circuit Breaker:** Toda llamada a `init`, `trigger`, `render` y `dispose` va envuelta en `try/catch` con monitor de tiempo por frame; si un cartucho visual lanza excepción o bloquea el hilo (>30 ms repetidos), el host vuelve automáticamente al cartucho TFT base sin interrumpir el audio.

---

## 3. Arquitectura del Sistema

```mermaid
flowchart TD
    subgraph MainThread["Hilo Principal (Vanilla TS + Tailwind CSS v4 + 60fps)"]
        Shell["Layout Shell (16:9 Desktop / 1 Columna Vertical)"]
        Bus["Micro Signal Store + ControlBus (Float32Array)"]
        CM["CodeMirror 6 + Parser AST de Stems + VU Gutter"]
        Rack["Rack Tactil (8 Encoders SVG, 4 Faders, Pads)"]
        TFTHost["TFT Cartridge Host (Canvas 2D / WebGL2 + Selector)"]
        MIDI["Universal Web MIDI Mapper (Learn + Profiles JSON)"]
        PluginMgr["Dynamic Plugin Runtime (ES Modules + Blob URLs + Fault Guard)"]
    end

    subgraph AudioThread["Hilo de Audio (Web Audio API + AudioWorklet)"]
        Strudel["@strudel/core + @strudel/transpiler + Cyclist"]
        SD["Superdough (Samplers + Multi-Op FM + registerSound)"]
        DSPPlugins["Plugins DSP Dinamicos (WebAudio Graph / AudioWorklet / WASM)"]
        Orbits["Per-Orbit Channel Strips (Gain + Analyser)"]
        FXWorklet["AudioWorklet: Roll/Stutter + DSP Load Meter"]
        Master["Master Limiter + Master Analyser -> Out"]
    end

    subgraph AILayer["Capa de IA (Interfaz AIProvider Unificada)"]
        Creds["sessionCredentials (RAM Only - Zero Persistence)"]
        OpenAICompat["OpenAI-Compat Client (Ollama / LM Studio / llama.cpp / BYOK)"]
        WebLLM["WebLLM Worker Opcional"]
        Algo["Mutador Algoritmico (0 MB Fallback)"]
        Validator["Validador AST + queryArc Dry-Run + Auto-Repair"]
    end

    subgraph StorageFS["Persistencia Asincrona & Workspace Local"]
        Dexie["Dexie.js (IndexedDB: sampleBanks, sampleBlobs, projects, midi, plugins, handles)"]
        FSA["File System Access API (Workspace: samples/, presets/, plugins/)"]
        Remote["Descarga Remota (strudel.json / GitHub / ZIP)"]
        SW["Service Worker (Workbox: App Shell + Core Pack)"]
    end

    FSA <-->|"Lectura/Escritura + Hot-Reload"| Dexie
    Remote -->|"Streaming + Progress"| Dexie
    Dexie -->|"Lazy AudioBuffer LRU"| SD
    FSA & Dexie -->|"Zero-Build ESM Load"| PluginMgr
    PluginMgr -->|"registerSound + createParams"| DSPPlugins --> Orbits
    PluginMgr -->|"mount/render 60fps"| TFTHost
    PluginMgr -.->|"ParamSpecs -> Auto-Map"| Rack
    PluginMgr -.->|"Custom Synths API"| OpenAICompat
    CM -->|"AST + .orbit(n)"| Strudel
    Bus -->|"ref() signals"| Strudel
    Rack --> Bus
    Rack -->|"AudioParam 0ms"| Orbits
    Rack -->|"Momentaneo"| FXWorklet
    MIDI --> Rack & Shell
    Strudel --> SD --> Orbits --> FXWorklet --> Master
    Orbits -.->|"RMS per orbit"| CM
    Master -.->|"Waveform + FFT"| TFTHost
    Strudel -.->|"Cycle + queryArc"| TFTHost
    Creds --> OpenAICompat
    Shell --> OpenAICompat & WebLLM & Algo --> Validator --> CM
    SD <--> SW
```

### Estructura de Directorios Propuesta (`src/`)

```text
strudel-ai/
├── LICENSE                      # GNU AGPL-3.0-or-later
├── README.md                    # Documentación + Créditos Strudel / Superdough / TidalCycles
├── index.html                   # Shell semántico + PWA manifest
├── vite.config.ts               # Vite + @tailwindcss/vite + vite-plugin-pwa
├── public/
│   ├── samples/core/            # Core Offline Pack (TR-808, TR-909, percusión esencial)
│   ├── midi-profiles/           # Catálogo de perfiles Web MIDI preconfigurados y comunitarios (.midi-profile.json + index.json)
│   └── icons/                   # Iconos PWA
├── schemas/
│   └── midi-profile.schema.json # JSON Schema oficial para validar perfiles comunitarios (CI + importación)
└── src/
    ├── main.ts                  # Bootstrap + gestión de layout 16:9 / vertical
    ├── styles/
    │   ├── app.css              # Tailwind v4 (@import "tailwindcss") + @theme hardware
    │   └── layout.css           # Grid 16:9 escalable + único breakpoint vertical
    ├── state/
    │   ├── signal.ts            # Primitiva reactiva ultra-ligera (~60 LOC)
    │   ├── appStore.ts          # Transporte, BPM, Swing, Key, stem activo, cartucho activo
    │   └── controlBus.ts        # Float32Array + mapeo contextual de knobs/params
    ├── storage/
    │   ├── db.ts                # Esquema Dexie.js (IndexedDB asíncrono)
    │   ├── sampleBankManager.ts # Descarga remota (strudel.json/GitHub/ZIP) + import local -> Dexie
    │   └── audioBufferCache.ts  # Decodificación lazy Blob -> AudioBuffer con caché LRU
    ├── workspace/
    │   ├── fsAccess.ts          # File System Access API + persistencia de Handle en Dexie
    │   ├── workspaceScanner.ts  # Escaneo de samples/, presets/, plugins/ + Hot-Reload / Observer
    │   └── fallbackImporter.ts  # Fallback webkitdirectory + exportar ZIP para navegadores sin FSA
    ├── plugins/
    │   ├── pluginTypes.ts       # Contratos públicos: DspSynthPlugin y VisualCartridgePlugin
    │   ├── pluginLoader.ts      # Carga ESM sin compilación vía Blob URL + addModule() + WASM
    │   ├── pluginRegistry.ts    # Ciclo de vida (enable/disable/reload/dispose) + Fault Guard
    │   └── builtins/
    │       └── tftGrooveboxCartridge.ts  # La TFT por defecto implementada como Cartucho nativo
    ├── audio/
    │   ├── strudelEngine.ts     # @strudel/core + @strudel/webaudio + hot-swap sin cortes
    │   ├── orbitMixer.ts        # Channel Strips por orbit (Gain, Mute/Solo, AnalyserNode)
    │   └── worklets/
    │       ├── dspMeter.worklet.ts
    │       └── beatRepeat.worklet.ts
    ├── editor/
    │   ├── codeConsole.ts       # CodeMirror 6 + minimapa + barra RUN/STOP/CLEAR/MUTE ALL
    │   ├── stemParser.ts        # Parser AST incremental de bloques $label: y params FM/FX/Plugin
    │   ├── stemGutter.ts        # Gutter CM6 (VU meter + M/S + barra de color + ✦ Mutate)
    │   └── codePatcher.ts       # Ediciones quirúrgicas AST
    ├── tft/
    │   ├── tftHost.ts           # Host Canvas2D/WebGL2 High-DPI, loop rAF y selector de cartuchos
    │   ├── oscilloscope.ts      # Onda con zero-crossing trigger (usado por cartucho base)
    │   ├── spectrogram.ts       # FFT logarítmico + peak-hold
    │   ├── stepSequencer.ts     # Matriz 16 pasos sincronizada al cycle + edición por clic
    │   └── fmDiagram.ts         # Grafo interactivo OP1–OP4 conectado a Superdough FM
    ├── rack/
    │   ├── rotaryEncoder.ts     # Encoder SVG táctil (drag vertical, Shift fino, LED ring)
    │   ├── channelFader.ts      # Fader vertical logarítmico
    │   ├── perfPad.ts           # Pads MUTE / SOLO / ROLL / STUTTER
    │   └── rackController.ts    # Pestañas MACRO / FX / FM SYNTH / MATRIX + params de plugins DSP
    ├── ai/
    │   ├── types.ts             # Interfaz AIProvider y esquema de respuesta estructurada
    │   ├── sessionCredentials.ts # Clave estrictamente en RAM (inaccesible para plugins y storage)
    │   ├── openaiClient.ts      # Cliente /v1/chat/completions (Ollama, LM Studio, llama.cpp, BYOK)
    │   ├── webllmProvider.ts    # Proveedor opcional @mlc-ai/web-llm en Web Worker
    │   ├── algoMutator.ts       # Fallback algorítmico (0 MB)
    │   ├── promptBuilder.ts     # Diccionario Strudel + bancos cargados + plugins DSP activos
    │   └── strudelValidator.ts  # Transpilación + dry-run queryArc + auto-reparación
    ├── midi/
    │   ├── midiEngine.ts        # Web MIDI API (hot-plug, clock opcional, feedback LED out)
    │   ├── targetRegistry.ts    # Registro universal de controles mapeables (incl. params de plugins)
    │   ├── midiLearn.ts         # Overlay visual MIDI MAP + autodetección CC abs/rel/Note/PitchBend
    │   ├── profileSchema.ts     # Validador de esquema .midi-profile.json + resolución en 3 niveles
    │   └── profileStore.ts      # Catálogo comunitario + overrides en Dexie/Workspace + exportar PR
    └── ui/
        ├── transportBar.ts      # Zona 1 (horizontal 1 fila / vertical 2 filas + badge Workspace)
        ├── promptBar.ts         # Prompt Bar (GENERATE / MUTATE / APPEND)
        ├── verticalNav.ts       # Barra inferior vertical (SYNTH / CODE / AI / MIXER / MIDI)
        ├── settingsDialog.ts    # <dialog>: IA, Audio, Workspace, Bancos de Samples, Plugins, Créditos
        └── midiDialog.ts        # Inspector genérico de mapeos y perfiles JSON
```

---

## 4. Diseño Detallado de los Subsistemas Clave

### 4.1. Almacenamiento Asíncrono con Dexie.js y Gestor de Bancos de Samples
Todo el almacenamiento local no sensible se centraliza en **Dexie.js** (`strudel-ai-db`):

```ts
// Esquema conceptual en src/storage/db.ts
this.version(1).stores({
  sampleBanks:      'id, name, source, updatedAt',
  sampleBlobs:      'key, bankId, soundName, [bankId+soundName]',
  projects:         'id, name, updatedAt',
  midiProfiles:     'id, deviceName, updatedAt',
  plugins:          'id, type, name, enabled, source',
  workspaceHandles: 'id, name, lastOpenedAt',
});
```

- **Eficiencia de disco y RAM:** Los samples se guardan en `sampleBlobs` en su formato original comprimido (`Blob` / `ArrayBuffer` `.wav`, `.ogg`, `.mp3`, `.flac`), ocupando 5×–10× menos espacio que PCM crudo. Al disparar un sonido, `audioBufferCache.ts` decodifica de forma asíncrona (`decodeAudioData`) a una caché LRU en RAM e inyecta el buffer en Superdough sin peticiones de red.
- **3 vías de entrada de bancos:**
  1. **Descarga remota (Internet → Dexie):** Compatible con manifiestos `strudel.json` (`dough-samples`, repos `github:user/repo`, URLs directas) y paquetes `.zip` (descompresión streaming con `fflate`), con barra de progreso por archivo, reanudación/cancelación y borrado selectivo de bancos.
  2. **Importación local puntual:** Arrastrar y soltar carpetas o ficheros `.wav/.ogg/.mp3/.flac` (infiere automáticamente la jerarquía `banco/sonido/01.wav` → `s("bd sd").bank("mi-kit")`).
  3. **Vinculación directa desde el Workspace Local** (sin duplicar gigabytes innecesariamente, con opción de "Cachear en IndexedDB para uso sin carpeta").
- **Gestión de cuota:** Al instalar el primer banco se solicita `navigator.storage.persist()` para evitar purgas automáticas del navegador y se muestra el uso real vía `navigator.storage.estimate()`.

### 4.2. Workspace en Sistema de Ficheros Local (File System Access API)
Permite trabajar contra una carpeta real del disco duro (ideal para mantener tus samples, presets y plugins propios versionados en Git o sincronizados entre máquinas):

```text
mi-workspace-strudel/
├── workspace.json               # Preferencias locales (BPM inicial, bancos por defecto, cartucho TFT)
├── samples/                     # Subcarpetas auto-indexadas como bancos Strudel
│   ├── analog-kit/
│   │   ├── bd/ (kick1.wav, kick2.wav)
│   │   ├── sd/ (snare.wav)
│   │   └── strudel.json         # Opcional: si falta, el scanner lo sintetiza al vuelo
│   └── vocal-chops/
├── presets/                     # Sesiones (.strudel.js + .session.json)
├── midi-profiles/               # Perfiles MIDI personalizados/comunitarios (.midi-profile.json)
└── plugins/
    ├── dsp/                     # Sintetizadores / Motores DSP dinámicos (.js o carpeta con manifest)
    │   └── acid303/
    │       ├── index.js         # Módulo ES principal (cero compilación)
    │       └── processor.worklet.js  # Opcional: AudioWorklet (+ opcional dsp.wasm)
    └── visuals/                 # Cartuchos visuales TFT (.js o carpeta)
        └── cyber-radar.js
```

- **Reconexión sin fricción:** El `FileSystemDirectoryHandle` devuelto por `window.showDirectoryPicker()` se almacena en Dexie (`workspaceHandles`). En la siguiente apertura de la PWA aparece un indicador compacto en Zona 1 (*"Reconectar Workspace"*): con 1 clic se ejecuta `handle.requestPermission({ mode: 'readwrite' })` y se re-indexa toda la librería en milisegundos.
- **Hot-Reload de desarrollo:** Botón rápido de recarga (`↻ Rescan Workspace`) + soporte progresivo de `FileSystemObserver` (cuando esté disponible en el navegador) para recargar plugins o samples recién editados en VS Code sin refrescar la app.
- **Fallback universal:** En navegadores sin File System Access API (ej. Firefox/Safari), el gestor ofrece importación de carpeta mediante `<input webkitdirectory>` hacia Dexie y exportación de sesión/workspace en `.zip`.

### 4.3. Sistema de Plugins Dinámicos Sin Compilación (Zero-Build Runtime)
Ambos tipos de plugin se escriben en **JavaScript ES Module estándar** (sin pasos de build, webpack ni transpilación) y se inyectan dinámicamente mediante `Blob` URLs (`import(/* @vite-ignore */ blobUrl)`), tanto desde `workspace/plugins/` como importando un `.js` suelto hacia Dexie.

#### Tipo A — Motores DSP / Sintetizadores (`type: 'dsp-synth'`)
```ts
export interface DspSynthPlugin {
  id: string;                 // ej. "custom.acid303"
  type: 'dsp-synth';
  soundName: string;          // invocable en Strudel: .s("acid303")
  name: string;               // ej. "Acid 303 Engine"
  version: string;
  author?: string;
  workletFile?: string;       // opcional: archivo hermano cargado con audioWorklet.addModule(blobUrl)
  wasmFile?: string;          // opcional: ArrayBuffer WASM pasado a init() / Worklet
  params: PluginParamSpec[];  // [{ id, label, min, max, default, curve, unit }]
  init?(ctx: DspHostContext): Promise<void> | void;
  trigger(time: number, value: StrudelHapValue, onended: () => void, ctx: DspVoiceContext): {
    node: AudioNode;          // se conecta automáticamente a FX + Orbit del stem!
    stop: (stopTime: number) => void;
  };
  dispose?(): void;
}
```
**Integración profunda automática:**
1. **Strudel (`registerSound` + `createParams`):** Al activar el plugin, queda disponible al instante en el editor (`.s("acid303").accent(0.8).slide(0.3)`) y su salida `{ node, stop }` entra directamente en la cadena de efectos y **Orbit** del stem (heredando gratis faders 0 ms, Mute/Solo, VU meter y `ROLL/STUTTER`).
2. **Rack Táctil (Zona 3) + MIDI:** Al enfocar un stem que usa ese motor, los 8 encoders de la pestaña de síntesis adoptan automáticamente los `params[]` declarados por el plugin y se vuelven mapeables por MIDI Learn.
3. **IA Local / BYOK:** `promptBuilder.ts` añade automáticamente al prompt la firma de tus sintes DSP activos y tus bancos de samples locales, permitiendo pedirle a la IA *"crea una línea ácida con `acid303` y percusión del banco `analog-kit`"*.

#### Tipo B — Cartuchos Visuales (`type: 'visual-cartridge'`)
La propia pantalla TFT por defecto (Osciloscopio + FFT + 16-Step + OP1–OP4) se construye como el cartucho integrado `builtin:tft-groovebox`. Un selector discreto en el bisel de la Zona 2 permite **cambiar de cartucho en caliente** sin tocar el audio:

```ts
export interface VisualCartridgePlugin {
  id: string;
  type: 'visual-cartridge';
  name: string;
  version: string;
  author?: string;
  renderer: 'canvas2d' | 'webgl2';
  params?: PluginParamSpec[];       // ej. intensidad, zoom, paleta
  mount(canvas: HTMLCanvasElement, host: VisualHostContext): Promise<void> | void;
  render(frame: VisualFrameState): void; // 60fps con TypedArrays pre-alocados (cero GC)
  resize?(width: number, height: number, dpr: number): void;
  onPointer?(ev: VisualPointerEvent): void; // opcional: cartuchos táctiles/interactivos
  unmount(): void;
}
```
- **`VisualFrameState` entregado en cada frame:** `time`, `dt`, `bpm`, `cycle`, `step16`, `isPlaying`, `masterTimeDomain` (`Float32Array`), `masterFrequency` (`Uint8Array`), `activeStem` (color, RMS, FFT, *haps* activos del ciclo), `stems[]` (RMS y estado de cada pista para visuales reactivos por stem) y `knobs` (`Float32Array` para modular shaders desde tu controlador MIDI).
- **Fault Guard:** Si un cartucho lanza error en `mount`/`render` o supera el presupuesto de frame repetidamente, el host lo desmonta limpiamente, restaura `builtin:tft-groovebox` y muestra el stack trace en un aviso no intrusivo.

### 4.4. Layout 16:9 (1080p Escalable) + Único Modo Vertical
- **Horizontal (`16:9` base `1920×1080`):** `100vw × 100dvh` (`overflow: hidden`) escalado proporcionalmente (`min(0.8333vw, 1.4815vh)`) para nitidez nativa en 1080p, 1440p y 4K.
- **Único reordenamiento vertical (`@media (max-width: 1024px), (max-aspect-ratio: 11/10)`):** Pila exacta a la segunda maqueta (cabecera 2 líneas → TFT ancho completo → Rack compacto → Consola con `RUN/STOP/CLEAR/MUTE ALL` + Prompt Bar → barra fija `SYNTH / CODE / AI / MIXER / MIDI`).

### 4.5. IA OpenAI-Compatible (Sesión Efímera) y Web MIDI Genérico + Perfiles Comunitarios
- **IA:** Cliente universal `POST {baseUrl}/v1/chat/completions` con presets de 1 clic (Ollama, LM Studio, llama.cpp, BYOK Cloud) + diagnóstico automático de CORS + `sessionCredentials.ts` 100% en RAM (nunca toca disco ni storage) + WebLLM opcional + fallback algorítmico 0 MB.
- **Web MIDI Universal + Ecosistema de Perfiles Preconfigurados:**
  - **Motor Genérico:** Registro de targets normalizados (`0..1` / trigger) para encoders, faders, pads, transporte, parámetros de plugins DSP y `ai.mutate`; soporte de CC 7/14-bit absoluto y **encoders relativos** (2's complement, binary offset, sign-bit), Note toggle/momentary, PitchBend y feedback LED de salida.
  - **Formato Abierto Comunitario (`.midi-profile.json` + `schemas/midi-profile.schema.json`):** Incluye `schemaVersion`, `id`, `manufacturer`, `model`, `author`, `version`, `notes` (ej. modo/preset hardware requerido), `matchers` (patrones sobre `MIDIInput.name` para **autodetección Plug & Play** al enchufar el controlador) y la tabla declarativa de mapeos.
  - **Resolución en 3 niveles (prioridad):**
    1. **Overrides del usuario** (`workspace/midi-profiles/` o Dexie): al ajustar con MIDI Learn sobre un perfil base, se guarda tu personalización sin alterar el original (con botón *"Restaurar perfil base"*).
    2. **Catálogo comunitario integrado** (`public/midi-profiles/` precacheado offline + opción de sincronizar índice comunitario): incluye perfiles base listos para usar (p. ej. *M-VAVE SMK-25*, *M-VAVE SMC-Mixer / FM-1*, *Akai MPK Mini*, *Arturia MiniLab*, *Novation LaunchControl XL*, *Generic 8-Knob + 4-Fader*).
    3. **MIDI Learn en blanco / clonación:** para cualquier hardware nuevo no catalogado.
  - **Flujo de contribución sin fricción:** Botón **"Exportar para la comunidad"** en el inspector MIDI que genera el `.midi-profile.json` ya validado contra el JSON Schema y con metadatos listos para compartir por PR o importar por fichero/URL.

### 4.6. Licencia AGPL-3.0 y Atribución Explícita
- `LICENSE` GNU **AGPL-3.0-or-later** en raíz.
- Créditos destacados en `README.md` y modal *"Créditos"* dentro de la app acreditando a **Felix Roos** y contribuidores de **Strudel** (`@strudel/*`) y **Superdough**, a **Alex McLean** y la comunidad de **TidalCycles**, a **CodeMirror 6**, a **Dexie.js** y a los autores de los bancos abiertos de samples.

---

## 5. Plan de Desarrollo por Fases (12–14 Semanas)

### Fase 0 — Fundación, Dexie DB, Licencia y Spike Técnico (Semana 1)
- [x] Inicializar repositorio con `LICENSE` (AGPL-3.0), `README.md` con créditos, **Vite + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + `dexie`** (cero frameworks UI).
- [x] Implementar `src/state/signal.ts`, `controlBus.ts` y esquema inicial `src/storage/db.ts` (Dexie).
- [x] **Spike A (Audio + Orbits + `registerSound`):** Validar `@strudel/core`, `@strudel/webaudio`, `@strudel/transpiler`, `superdough`, inyección de `.orbit(n)`, `GainNode`/`AnalyserNode` por pista, señales `ref()` y registro dinámico de un sinte de prueba vía `registerSound`.
- [x] **Spike B (IA OpenAI-Compat):** Validar cliente `/v1/chat/completions` con clave efímera en RAM + validador AST + dry-run `queryArc`.
- [x] Preparar **Core Offline Sample Pack** (TR-808, TR-909, kit base) precacheado y cargable vía `audioBufferCache.ts`.
- **Verificación:** 2 pistas Strudel + 1 sinte custom sonando con VUs independientes, modulación sin glitches y respuesta validada desde endpoint OpenAI-compatible.

### Fase 1 — Shell Hardware 16:9 / Vertical + Editor Stem-Aware (Semanas 2–3)
- [x] Maquetar tokens hardware en Tailwind v4 y el grid dual exacto: **Desktop 16:9 escalable (1080p→4K)** + **único reordenamiento vertical** con barra `SYNTH / CODE / AI / MIXER / MIDI`.
- [x] Construir **Zona 1**: transporte, `BPM` + `TAP`, `CYCLE`, `SWING`, `KEY`, `AudioWorklet` de carga DSP, medidor Master, estado de IA, indicador de Workspace y `<dialog>` de Ajustes + Créditos.
- [x] Integrar **CodeMirror 6** + parser AST de stems `$label:` + gutter personalizado (VU meter por orbit, `M`/`S`, barra de color, `✦`, colapso) + minimapa + barra `RUN / STOP / CLEAR / MUTE ALL`.
- **Verificación:** Edición multipista en vivo sin cortes en 1080p, 4K y vertical con VUs a 60 fps.

### Fase 2 — Rack Táctil Bidireccional y Performance Pads (Semanas 4–5)
- [x] Implementar controles táctiles puros (Pointer Events + SVG/CSS): **8 Encoders rotatorios** con LED ring, **4 Faders verticales** logarítmicos y **Pads táctiles**.
- [x] Conectar encoders al `ControlBus` con auto-vinculación al stem enfocado y pestañas `MACRO`, `FX`, `FM SYNTH`, `MATRIX` (inyectando parámetros en AST al primer giro si no existen).
- [x] Conectar faders a los `GainNode` de orbits (0 ms) e implementar el `AudioWorklet` de **`ROLL` / `STUTTER`** sincronizado al BPM.
- **Verificación:** Actuación completa de 4 pistas solo con el rack táctil sin stutter.

### Fase 3 — Host de Cartuchos TFT y Cartucho Base Interactivo (Semanas 6–7)
- [x] Construir `tftHost.ts` (gestión Canvas 2D / WebGL2 High-DPI, selector de cartuchos en el bisel, bucle `rAF` con `VisualFrameState` pre-alocado y *Fault Guard*).
- [x] Implementar el cartucho integrado `builtin:tft-groovebox`:
  - **Osciloscopio** con *zero-crossing trigger* (Master / Stem).
  - **Espectrograma FFT** logarítmico con *peak-hold*.
  - **Secuenciador LED de 16 pasos** sincronizado al `cycle` + edición directa por clic sobre el stem enfocado.
  - **Diagrama FM `OP1`–`OP4`** bidireccional conectado a los operadores FM de Superdough.
- **Verificación:** Sincronía a 60 fps entre audio, código, pasos interactivos y operadores FM.

### Fase 4 — Gestor de Samples (Dexie), Workspace Local y Plugins Dinámicos (Semanas 8–10)
- [x] Implementar **`sampleBankManager.ts` + UI de Librería**: descarga asíncrona desde URLs `strudel.json` / GitHub / `.zip` (`fflate`) + importación drag&drop local hacia Dexie, `navigator.storage.persist()`, barra de progreso y monitor de espacio.
- [x] Implementar **`workspace/` (File System Access API)**: selector de carpeta, persistencia de `FileSystemDirectoryHandle` en Dexie con reconexión en 1 clic, escaneo automático de `samples/`, `presets/`, `plugins/dsp/` y `plugins/visuals/`, botón Hot-Reload (+ `FileSystemObserver` progresivo) y fallback `webkitdirectory`.
- [x] Implementar **`plugins/` (Runtime Zero-Build)**:
  - Cargador ESM vía `Blob` URLs + `audioWorklet.addModule(blobUrl)` + soporte opcional `.wasm`.
  - Registro dinámico de **Motores DSP / Sintetizadores** (`registerSound` + `createParams` + auto-mapeo al Rack Zona 3).
  - Carga en caliente de **Cartuchos Visuales** en `tftHost.ts` con aislamiento de errores.
  - Entregar **2 plugins de ejemplo listos para copiar/modificar** en `examples/plugins/` (1 sintetizador DSP + 1 cartucho visual WebGL2/Canvas2D).
- **Verificación:** Abrir una carpeta local, cargar un banco de samples propio, modificar un archivo `.js` de sintetizador DSP y un cartucho visual en disco, pulsar *Recargar* y usarlos inmediatamente sin reiniciar ni compilar.

### Fase 5 — Motor de IA OpenAI-Compatible, Validador y Mutación (Semanas 11–12)
- [x] Completar `sessionCredentials.ts` (estrictamente en RAM) y panel de proveedores (Ollama, LM Studio, llama.cpp, BYOK Cloud, autodetección `/v1/models`, asistente CORS) + proveedor opcional WebLLM.
- [x] Enriquecer `promptBuilder.ts` para inyectar dinámicamente el contexto musical (`BPM`/`KEY`/`SWING`/stems) **junto con los bancos de samples instalados en Dexie/Workspace y los plugins DSP activos**.
- [x] Completar `strudelValidator.ts` (AST + `queryArc` dry-run + auto-reparación), `algoMutator.ts` y la **Prompt Bar** (`GENERATE BLOCK`, `MUTATE`, `APPEND`, botón `✦` por stem y comparador A/B).
- **Verificación:** Pedir a la IA patrones usando tanto bancos estándar como un banco local y un plugin DSP custom, sin romper jamás el audio ni persistir claves sensibles.

### Fase 6 — Modelo Genérico Web MIDI, Perfiles Comunitarios, PWA Offline y Exportación (Semanas 13–14)
- [ ] Implementar `midiEngine.ts` + `targetRegistry.ts` (CC abs/rel, 14-bit, Note toggle/momentary, PitchBend, Note Input en escala, feedback LED y soporte automático de parámetros de plugins DSP).
- [ ] Definir `schemas/midi-profile.schema.json` + `profileSchema.ts` y crear el **catálogo inicial de perfiles preconfigurados** en `public/midi-profiles/` (M-VAVE SMK-25, M-VAVE SMC-Mixer/FM-1, Akai MPK Mini, Arturia MiniLab, LaunchControl XL y plantilla genérica) con autodetección por `matchers` y resolución en 3 niveles (Overrides Usuario → Catálogo Comunitario → MIDI Learn).
- [ ] Implementar overlay **`MIDI MAP` (Learn)** + inspector de mapeos (curva, rango, inversión, restaurar perfil base) + **Exportar para la comunidad / Importar `.midi-profile.json`** (Dexie y `workspace/midi-profiles/`) + guía `CONTRIBUTING_MIDI.md`.
- [ ] Gestión completa de proyectos (Dexie + guardado directo a `workspace/presets/`), grabación Master a `.wav`/`.webm` y auditoría final PWA en modo avión real.
- **Verificación:** Conectar un controlador catalogado y verlo auto-mapearse Plug & Play; ajustar un control con MIDI Learn como override, exportar un `.midi-profile.json` validado por schema y verificar la PWA 100% operativa offline.

---

## 6. Riesgos Clave y Mitigaciones

| Riesgo | Impacto | Mitigación |
| :--- | :---: | :--- |
| **Plugin dinámico con bucle infinito o error en directo** | Alto | *Fault Guard* (`try/catch` + watchdog de tiempo por frame); desactiva el plugin problemático y restaura el cartucho/sonido base sin detener el reloj ni el resto de pistas. |
| **Fuga de API Key BYOK hacia storage o plugins** | Crítico | `sessionCredentials.ts` en closure privado no exportado a contexto global ni a plugins; prohibido persistir; saneamiento en logs y purga inmediata. |
| **Exceso de RAM al cargar muchos bancos de samples** | Alto | Dexie guarda audio comprimido (`Blob`); `audioBufferCache.ts` decodifica bajo demanda con política LRU (ej. tope configurable 256–512 MB en RAM) y libera buffers no usados. |
| **Navegador sin File System Access API (Firefox/Safari)** | Medio | Detección de capacidades con degradación limpia a `webkitdirectory` → Dexie + descarga/subida de paquetes `.zip`. |
| **CORS en servidores locales (Ollama / LM Studio) o bancos remotos** | Medio | Diagnóstico automático con comando exacto para Ollama/LM Studio y validación clara de cabeceras CORS en URLs remotas de samples. |
| **Alucinaciones de sintaxis Strudel (y sintaxis de plugins custom)** | Alto | Salida estructurada + diccionario dinámico generado desde el registro real de bancos/plugins + validador AST + dry-run `queryArc` + 1 auto-reparación. |
