import supersawSource from '../../examples/plugins/dsp/supersaw-unison.js?raw';
import cyberVectorscopeSource from '../../examples/plugins/visuals/cyber-vectorscope.js?raw';
import plasmaWebgl2Source from '../../examples/plugins/visuals/plasma-shader.webgl2.js?raw';

export interface ExamplePluginTemplate {
  id: string;
  filename: string;
  subfolder: 'dsp' | 'visuals';
  title: string;
  description: string;
  sourceCode: string;
}

export const EXAMPLE_PLUGIN_TEMPLATES: readonly ExamplePluginTemplate[] = [
  {
    id: 'example:supersaw',
    filename: 'supersaw-unison.js',
    subfolder: 'dsp',
    title: 'JP-8000 SuperSaw Unison (DSP Synth)',
    description:
      'Sintetizador de 5 osciladores sawtooth desafinados en estéreo + sub-oscilador y filtro resonante. Invocable con .s("supersaw").detune(0.4).spread(0.8)',
    sourceCode: supersawSource,
  },
  {
    id: 'example:cyber-vectorscope',
    filename: 'cyber-vectorscope.js',
    subfolder: 'visuals',
    title: 'Cyber Vectorscope + Polar Radar (TFT Canvas2D)',
    description:
      'Cartucho visual de fase X/Y Lissajous modulado por K1 + radar polar de 16 pasos y anillos de energía por Orbit.',
    sourceCode: cyberVectorscopeSource,
  },
  {
    id: 'example:plasma-webgl2',
    filename: 'plasma-shader.webgl2.js',
    subfolder: 'visuals',
    title: 'Harmonic Cyber Plasma (TFT WebGL2 Shader)',
    description:
      'Cartucho GLSL ES 3.0 acelerado por GPU (`renderer: "webgl2"`) reactivo al pico de audio, ciclo y K1 Morph.',
    sourceCode: plasmaWebgl2Source,
  },
];
