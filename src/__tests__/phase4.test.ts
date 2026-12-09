import { describe, expect, it } from 'vitest';
import { evalScope, ref } from '@strudel/core';
import { unzipSync, zipSync } from 'fflate';
import {
  inferSoundNameFromPath,
  parseStrudelManifest,
  resolveManifestUrl,
  sanitizeBankId,
  sanitizeSoundName,
} from '../storage/sampleBankManager.ts';
import { loadPluginFromSource, validateDynamicPlugin } from '../plugins/pluginLoader.ts';
import { EXAMPLE_PLUGIN_TEMPLATES } from '../plugins/examplePlugins.ts';
import { registerCustomSynthControls } from '../plugins/dspPluginHost.ts';
import { extractStemSoundName } from '../editor/stemParser.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import {
  formatPresetWithMetadata,
  parsePresetMetadataHeader,
} from '../workspace/workspaceManager.ts';

let phase4ScopeReady = false;
const ensurePhase4Scope = async () => {
  if (phase4ScopeReady) return;
  await evalScope(
    import('@strudel/core'),
    import('@strudel/mini'),
    import('@strudel/tonal'),
    {
      knob: (_name: string, fallback = 0.5) => ref(() => fallback),
      k1: ref(() => 0.5),
      k2: ref(() => 2),
      k3: ref(() => 2.5),
      k4: ref(() => 0.25),
      k5: ref(() => 1400),
      k6: ref(() => 6),
      k7: ref(() => 0.25),
      k8: ref(() => 0.35),
    },
  );
  phase4ScopeReady = true;
};

describe('Phase 4 — Sample Bank Manager Normalization & Manifest Parsing', () => {
  it('sanitizes bank IDs without underscores so Superdough bank_sound lookup never collides', () => {
    expect(sanitizeBankId('My_Analog Kit 909!')).toBe('my-analog-kit-909');
    expect(sanitizeBankId('Dirt_Samples')).toBe('dirt-samples');
    expect(sanitizeSoundName('Kick-01')).toBe('kick01');
  });

  it('resolves github: shorthands and base URLs into concrete strudel.json URLs', () => {
    const gh = resolveManifestUrl('github:tidalcycles/Dirt-Samples');
    expect(gh.manifestUrl).toBe(
      'https://raw.githubusercontent.com/tidalcycles/Dirt-Samples/main/strudel.json',
    );
    expect(gh.suggestedBankId).toBe('dirt-samples');

    const ghBranch = resolveManifestUrl('github:eddyflux/crate/master');
    expect(ghBranch.manifestUrl).toBe(
      'https://raw.githubusercontent.com/eddyflux/crate/master/strudel.json',
    );

    const baseFolder = resolveManifestUrl('https://samples.example.com/kits/electro909/');
    expect(baseFolder.manifestUrl).toBe('https://samples.example.com/kits/electro909/strudel.json');
    expect(baseFolder.suggestedBankId).toBe('electro909');
  });

  it('parses strudel.json manifests with _base, strings, arrays, and object maps', () => {
    const manifest = {
      _base: 'https://cdn.example.com/kit/',
      bd: ['bd/01.wav', 'bd/02.wav', 'bd/03.wav'],
      sd: 'sd/snare.wav',
      piano: { c3: 'piano/c3.ogg', e3: 'piano/e3.ogg' },
    };

    const entries = parseStrudelManifest(
      manifest,
      'https://cdn.example.com/kit/strudel.json',
      2,
    );
    expect(entries).toEqual([
      { soundName: 'bd', index: 0, url: 'https://cdn.example.com/kit/bd/01.wav' },
      { soundName: 'bd', index: 1, url: 'https://cdn.example.com/kit/bd/02.wav' },
      { soundName: 'sd', index: 0, url: 'https://cdn.example.com/kit/sd/snare.wav' },
      { soundName: 'piano', index: 0, url: 'https://cdn.example.com/kit/piano/c3.ogg' },
      { soundName: 'piano', index: 1, url: 'https://cdn.example.com/kit/piano/e3.ogg' },
    ]);
  });

  it('infers sound category names from nested paths and round-trips .zip archives via fflate', () => {
    expect(inferSoundNameFromPath('analog-kit/bd/kick_01.wav', 'analog-kit')).toBe('bd');
    expect(inferSoundNameFromPath('analog-kit/snare_02.wav', 'analog-kit')).toBe('snare');

    const packed = zipSync({
      'mykit/bd/01.wav': new Uint8Array([82, 73, 70, 70]),
      'mykit/hh/01.wav': new Uint8Array([82, 73, 70, 70]),
    });
    const unpacked = unzipSync(packed);
    expect(Object.keys(unpacked)).toEqual(['mykit/bd/01.wav', 'mykit/hh/01.wav']);
  });
});

describe('Phase 4 — Zero-Build Dynamic Plugin Loader & Example Templates', () => {
  it('loads and validates all 3 zero-build example plugins (DSP SuperSaw, Canvas2D Vectorscope, WebGL2 Plasma)', async () => {
    expect(EXAMPLE_PLUGIN_TEMPLATES).toHaveLength(3);

    const loaded = [];
    for (const tpl of EXAMPLE_PLUGIN_TEMPLATES) {
      const plugin = await loadPluginFromSource(tpl.sourceCode);
      loaded.push(plugin);
    }

    const supersaw = loaded.find((p) => p.id === 'example:supersaw');
    expect(supersaw?.type).toBe('dsp-synth');
    if (supersaw?.type === 'dsp-synth') {
      expect(supersaw.soundName).toBe('supersaw');
      expect(supersaw.params.map((p) => p.id)).toEqual([
        'detune',
        'spread',
        'subosc',
        'lpf',
        'resonance',
        'decay',
      ]);
    }

    const vectorscope = loaded.find((p) => p.id === 'example:cyber-vectorscope');
    expect(vectorscope?.type).toBe('visual-cartridge');
    if (vectorscope?.type === 'visual-cartridge') {
      expect(vectorscope.renderer).toBe('canvas2d');
    }

    const plasma = loaded.find((p) => p.id === 'example:plasma-webgl2');
    expect(plasma?.type).toBe('visual-cartridge');
    if (plasma?.type === 'visual-cartridge') {
      expect(plasma.renderer).toBe('webgl2');
    }
  });

  it('rejects malformed dynamic plugins with explicit validation errors', () => {
    expect(() => validateDynamicPlugin(null)).toThrow();
    expect(() =>
      validateDynamicPlugin({
        id: 'bad',
        name: 'Bad Synth',
        type: 'dsp-synth',
        soundName: 'bad sound!',
        params: [],
        trigger: () => ({}),
      }),
    ).toThrow(/soundName/i);
    expect(() =>
      validateDynamicPlugin({
        id: 'bad-vis',
        name: 'Bad Visual',
        type: 'visual-cartridge',
        renderer: 'canvas2d',
        mount: () => {},
      }),
    ).toThrow(/render/i);
  });
});

describe('Phase 4 — Dynamic DSP Synth Strudel Controls & Sound Detection', () => {
  it('registers custom DSP params in Strudel so .s("supersaw").detune().spread().subosc() validates cleanly', async () => {
    await ensurePhase4Scope();
    const supersawTpl = EXAMPLE_PLUGIN_TEMPLATES.find((t) => t.id === 'example:supersaw')!;
    const plugin = await loadPluginFromSource(supersawTpl.sourceCode);
    expect(plugin.type).toBe('dsp-synth');

    if (plugin.type === 'dsp-synth') {
      registerCustomSynthControls(plugin.params);
    }

    const code = [
      '$lead: note("f3 ab3 c4 eb4")',
      '  .s("supersaw")',
      '  .detune(0.45)',
      '  .spread(0.8)',
      '  .subosc(0.35)',
      '  .lpf(3600)',
    ].join('\n');

    expect(extractStemSoundName(code, '$lead')).toBe('supersaw');

    const check = await validateStrudelCode(code, ensurePhase4Scope);
    expect(check.errors).toEqual([]);
    expect(check.valid).toBe(true);
  });
});

describe('Phase 4 — Workspace Preset Metadata Serialization', () => {
  it('round-trips session header metadata (@bpm, @key, @swing) losslessly', () => {
    const serialized = formatPresetWithMetadata({
      name: 'acid-jam',
      code: '$bass: n("0 3 5 7").scale("F:minor").s("acid303")',
      bpm: 134,
      key: 'C:minor',
      swing: 18,
    });

    expect(serialized).toContain('@bpm 134 @key C:minor @swing 18');

    const parsed = parsePresetMetadataHeader(serialized);
    expect(parsed.bpm).toBe(134);
    expect(parsed.key).toBe('C:minor');
    expect(parsed.swing).toBe(18);
    expect(parsed.code).toContain('$bass: n("0 3 5 7").scale("F:minor").s("acid303")');
  });
});
