# STRUDEL AI // Hybrid Groovebox

> PWA/SPA de live coding musical estilo groovebox física construida sobre **Strudel** y **Superdough**, con **cero frameworks UI** (TypeScript puro + Tailwind CSS v4), IA OpenAI-compatible (local o BYOK efímero en RAM), librería de samples en IndexedDB (**Dexie.js**), workspace en sistema de ficheros local, plugins dinámicos sin compilación (DSP + Cartuchos Visuales) y soporte universal **Web MIDI**.

## Estado del Proyecto

- **Fase 0 (Fundación y Spike Técnico):** En ejecución — scaffolding Vite + Tailwind v4 + Dexie.js + motor Strudel/Superdough con aislamiento de orbits, señales `ref()`, sinte custom vía `registerSound`, cliente IA OpenAI-compatible (clave efímera en memoria) y validador AST + `queryArc` dry-run.

## Desarrollo Local

```bash
pnpm install
pnpm dev
```

## Seguridad y Privacidad (BYOK)

Las claves de API configuradas para proveedores compatibles con OpenAI se almacenan **exclusivamente en memoria RAM durante la sesión activa** (`src/ai/sessionCredentials.ts`). Nunca se escriben en `localStorage`, `sessionStorage`, `IndexedDB`, cookies ni logs, y se destruyen automáticamente al recargar o cerrar la pestaña.

## Créditos y Atribución

Este proyecto se apoya directamente sobre el trabajo extraordinario de la comunidad de live coding open-source:

- **[Strudel](https://strudel.cc/)** (`@strudel/core`, `@strudel/mini`, `@strudel/tonal`, `@strudel/transpiler`, `@strudel/webaudio`) — creado por **Felix Roos** y la comunidad de contribuidores de Strudel (licencia AGPL-3.0-or-later).
- **[Superdough](https://codeberg.org/uzu/strudel)** — motor de síntesis Web Audio, FM multi-operador y sampling de Strudel (licencia AGPL-3.0-or-later).
- **[TidalCycles](https://tidalcycles.org/)** — lenguaje original de patrones algorítmicos creado por **Alex McLean** y colaboradores.
- **[Dexie.js](https://dexie.org/)** — capa asíncrona para IndexedDB (Apache-2.0).
- **[CodeMirror 6](https://codemirror.net/)** — motor de edición de código creado por Marijn Haverbeke (MIT).
- Bancos de samples abiertos de la comunidad (`tidal-drum-machines`, `Dirt-Samples`, `dough-samples`).

## Licencia

Distribuido bajo licencia **GNU Affero General Public License v3.0 o posterior (`AGPL-3.0-or-later`)** para garantizar total compatibilidad con `@strudel/*` y `superdough`. Consulta el archivo [LICENSE](./LICENSE).
