# Contribuyendo Perfiles Web MIDI Comunitarios — STRUDEL AI // Hybrid Groovebox

STRUDEL AI utiliza un motor **Web MIDI genérico** capaz de mapear cualquier controlador físico USB/BLE MIDI (knobs absolutos, encoders infinitos relativos, faders, pads, pitchbend, teclado cuantizado a escala y feedback LED) mediante archivos declarativos `.midi-profile.json`.

Gracias a los perfiles comunitarios en `public/midi-profiles/`, cualquier persona que enchufe el mismo hardware obtiene experiencia **Plug & Play inmediata** sin configurar nada manualmente.

---

## 1. Flujo rápido desde la aplicación (sin editar JSON a mano)

1. Conecta tu controlador MIDI y abre el botón **`MIDI`** en la barra superior (Zona 1).
2. Selecciona un perfil parecido o la plantilla **`Generic MIDI — Universal 8-Knob + 4-Fader`**.
3. Pulsa **`MIDI LEARN`** (o **`OVERLAY MIDI MAP`**) y asigna cada potenciómetro, fader y pad físico a su destino (`knob.k1..k8`, `stem.1..8.gain`, `stem.1..8.mute`, `fx.roll-16`, `ai.mutate`, o parámetros `dsp.<synth>.<param>`).
4. Ajusta si algún control necesita curva (`linear`, `log`, `exp`), inversión o modo relativo (`rel-twos-comp`, `rel-binary-offset`, `rel-sign-bit`).
5. Pulsa **`EXPORTAR PARA LA COMUNIDAD`**: la aplicación valida tu perfil contra [`schemas/midi-profile.schema.json`](schemas/midi-profile.schema.json) y descarga `<id>.midi-profile.json`.

---

## 2. Estructura del archivo `.midi-profile.json`

Coloca tu archivo en `public/midi-profiles/<fabricante>-<modelo>.midi-profile.json` y añádelo a `public/midi-profiles/index.json`:

```json
{
  "schemaVersion": 1,
  "id": "mi-fabricante-mi-modelo",
  "manufacturer": "Mi Fabricante",
  "model": "Mi Modelo 25",
  "author": "Tu Nombre o @usuario",
  "version": "1.0.0",
  "notes": "Indica aquí si el hardware requiere un banco o preset concreto (ej. Preset 1 / DAW Mode).",
  "matchers": {
    "deviceNamePatterns": ["Mi Modelo", "MI-MODELO.*25"]
  },
  "noteInput": {
    "enabled": true,
    "channel": 1,
    "quantizeToKey": true
  },
  "mappings": [
    {
      "id": "k1",
      "label": "Knob 1 -> MORPH (K1)",
      "input": { "type": "cc", "channel": "any", "number": 70, "mode": "absolute" },
      "targetId": "knob.k1",
      "transform": { "min": 0, "max": 1, "curve": "linear", "invert": false }
    }
  ]
}
```

### Modos de entrada soportados (`input.mode`)
- `absolute`: potenciómetros y faders estándar (`0..127`, o `0..16383` con `type: "cc14"` + `ccLsb`).
- `rel-twos-comp`: encoders infinitos en complemento a 2 (`1..63` = `+`, `127..65` = `-`).
- `rel-binary-offset`: encoders infinitos con offset en 64 (ej. Arturia MiniLab, `65..127` = `+`, `63..0` = `-`).
- `rel-sign-bit`: bit 6 como signo (`1..63` = `+`, `65..127` = `-`).
- `toggle` / `momentary`: botones y pads (`note` o `cc`), con soporte opcional de `ledFeedback`.

### Destinos disponibles (`targetId`)
- **Macros Zona 3:** `knob.k1` .. `knob.k8`
- **Mixer Orbits (0 ms):** `stem.1.gain` .. `stem.8.gain`, `stem.1.mute` .. `stem.8.mute`, `stem.1.solo` .. `stem.8.solo`
- **Transporte:** `transport.play`, `transport.stop`, `transport.pause`, `transport.tap`, `transport.bpm`
- **Performance Pads FX:** `fx.roll-16`, `fx.roll-8`, `fx.stutter-32`, `fx.stutter-24`
- **IA en Directo:** `ai.mutate`, `ai.generate`
- **Plugins DSP Dinámicos:** `dsp.<soundName>.<paramId>` (ej. `dsp.acid303.accent`, `dsp.supersaw.detune`)

---

## 3. Verificación antes de abrir Pull Request

Ejecuta la suite de tests para validar automáticamente tu perfil contra el esquema oficial:

```bash
pnpm run test
```

Todos los archivos listados en `public/midi-profiles/index.json` son validados automáticamente por `src/__tests__/phase6.test.ts`.
