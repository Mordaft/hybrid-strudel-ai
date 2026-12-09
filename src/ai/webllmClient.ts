import { createSignal } from '../state/signal.ts';
import { buildSystemPrompt, buildUserPrompt } from './promptBuilder.ts';
import { extractPayload } from './openaiClient.ts';
import { validateStrudelCode } from './strudelValidator.ts';
import type { AiBlockResult, AiGenerationContext } from './types.ts';

export interface WebLlmState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  progress: number;
  modelId: string | null;
  message: string;
  webGpuAvailable: boolean;
}

export const WEBLLM_RECOMMENDED_MODELS = [
  {
    id: 'Qwen2.5-Coder-1.5B-Instruct-q4f16_1-MLC',
    label: 'Qwen2.5 Coder 1.5B (~1.1 GB VRAM · Rápido)',
  },
  {
    id: 'Qwen2.5-Coder-3B-Instruct-q4f16_1-MLC',
    label: 'Qwen2.5 Coder 3B (~2.1 GB VRAM · Mayor precisión)',
  },
  {
    id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC',
    label: 'Llama 3.2 3B (~2.0 GB VRAM · General)',
  },
] as const;

interface MinimalWebLlmEngine {
  chat: {
    completions: {
      create(req: {
        messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
        temperature?: number;
      }): Promise<{ choices?: Array<{ message?: { content?: string } }> }>;
    };
  };
  unload?: () => Promise<void>;
}

export function isWebGpuSupported(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

const WEBLLM_CDN_ESM = 'https://esm.run/@mlc-ai/web-llm';

/**
 * Optional 100% browser-local WebGPU inference engine powered by `@mlc-ai/web-llm`.
 * Zero bundle weight when unused: runtime module is lazy-imported on demand only if requested.
 */
export class WebLlmClient {
  readonly state = createSignal<WebLlmState>({
    status: 'idle',
    progress: 0,
    modelId: null,
    message: isWebGpuSupported()
      ? 'WebGPU detectado. Pulsa "Cargar modelo en GPU" para usar IA local 100% en navegador.'
      : 'WebGPU no está disponible en este navegador/dispositivo.',
    webGpuAvailable: isWebGpuSupported(),
  });

  private engine: MinimalWebLlmEngine | null = null;

  isReady(): boolean {
    return this.engine !== null && this.state.value.status === 'ready';
  }

  async loadModel(modelId: string): Promise<void> {
    if (!isWebGpuSupported()) {
      const msg = 'WebGPU no disponible. Usa Ollama/LM Studio o el modo algorítmico 0 MB.';
      this.state.update((prev) => ({ ...prev, status: 'error', message: msg }));
      throw new Error(msg);
    }

    const targetModel = modelId.trim() || WEBLLM_RECOMMENDED_MODELS[0].id;
    this.state.update((prev) => ({
      ...prev,
      status: 'loading',
      progress: 0,
      modelId: targetModel,
      message: `Cargando runtime WebLLM y pesos de ${targetModel}...`,
    }));

    try {
      if (this.engine?.unload) {
        await this.engine.unload();
        this.engine = null;
      }

      const webllmMod = (await import(/* @vite-ignore */ WEBLLM_CDN_ESM)) as {
        CreateMLCEngine?: (
          model: string,
          opts?: { initProgressCallback?: (rep: { progress?: number; text?: string }) => void },
        ) => Promise<MinimalWebLlmEngine>;
      };

      if (typeof webllmMod.CreateMLCEngine !== 'function') {
        throw new Error('No se pudo inicializar CreateMLCEngine desde @mlc-ai/web-llm.');
      }

      this.engine = await webllmMod.CreateMLCEngine(targetModel, {
        initProgressCallback: (report) => {
          const pct = Math.max(0, Math.min(1, report.progress ?? 0));
          this.state.update((prev) => ({
            ...prev,
            progress: pct,
            message: report.text || `Inicializando GPU (${Math.round(pct * 100)}%)...`,
          }));
        },
      });

      this.state.update((prev) => ({
        ...prev,
        status: 'ready',
        progress: 1,
        modelId: targetModel,
        message: `WebGPU listo: ${targetModel}`,
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.state.update((prev) => ({
        ...prev,
        status: 'error',
        progress: 0,
        message: `Error cargando WebLLM: ${msg}`,
      }));
      throw err;
    }
  }

  async unload(): Promise<void> {
    if (this.engine?.unload) {
      await this.engine.unload();
    }
    this.engine = null;
    this.state.update((prev) => ({
      ...prev,
      status: 'idle',
      progress: 0,
      modelId: null,
      message: 'Modelo WebGPU descargado de la VRAM.',
    }));
  }

  async generateValidatedBlock(
    ctx: AiGenerationContext,
    ensureScope: () => Promise<void>,
    temperature = 0.25,
  ): Promise<AiBlockResult> {
    if (!this.engine) {
      throw new Error('Modelo WebLLM no cargado todavía. Cárgalo primero desde Ajustes → WebLLM (WebGPU).');
    }

    const fallbackLabel = ctx.activeStemId ?? '$ai';
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: buildSystemPrompt(ctx) },
      { role: 'user', content: buildUserPrompt(ctx) },
    ];

    const firstRes = await this.engine.chat.completions.create({ messages, temperature });
    const firstRaw = firstRes.choices?.[0]?.message?.content ?? '';
    const firstPayload = extractPayload(firstRaw, fallbackLabel);
    const firstVal = await validateStrudelCode(firstPayload.code ?? '', ensureScope);

    if (firstVal.valid) {
      return {
        action: ctx.action,
        label: firstPayload.label ?? fallbackLabel,
        code: firstVal.sanitizedCode,
        explanation: firstPayload.explanation ?? 'Generado localmente en WebGPU.',
        repaired: false,
        provider: 'webllm',
      };
    }

    messages.push(
      { role: 'assistant', content: firstRaw },
      {
        role: 'user',
        content:
          `El código falló la validación de Strudel:\n${firstVal.errors.join('\n')}\n` +
          `Devuelve SOLO JSON válido con "label", "code" y "explanation".`,
      },
    );

    const repairRes = await this.engine.chat.completions.create({ messages, temperature });
    const repairRaw = repairRes.choices?.[0]?.message?.content ?? '';
    const repairPayload = extractPayload(repairRaw, fallbackLabel);
    const repairVal = await validateStrudelCode(repairPayload.code ?? '', ensureScope);

    if (!repairVal.valid) {
      throw new Error(`WebLLM falló tras auto-reparación:\n${repairVal.errors.join('\n')}`);
    }

    return {
      action: ctx.action,
      label: repairPayload.label ?? fallbackLabel,
      code: repairVal.sanitizedCode,
      explanation: repairPayload.explanation ?? 'Auto-reparado localmente en WebGPU.',
      repaired: true,
      provider: 'webllm',
    };
  }
}

export const webllmClient = new WebLlmClient();
