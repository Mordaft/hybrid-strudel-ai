import { getAuthorizationHeader, redactSecrets } from './sessionCredentials.ts';
import { AI_BLOCK_JSON_SCHEMA, buildSystemPrompt, buildUserPrompt } from './promptBuilder.ts';
import { stripMarkdownFences, validateStrudelCode } from './strudelValidator.ts';
import type { AiBlockResult, AiGenerationContext } from './types.ts';

export interface OpenAiRequestOptions {
  baseUrl: string;
  model: string;
  temperature?: number;
  signal?: AbortSignal;
}

interface RawAiPayload {
  label?: string;
  code?: string;
  explanation?: string;
}

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function diagnoseConnectionError(baseUrl: string, err: unknown): string {
  const msg = redactSecrets(err instanceof Error ? err.message : String(err));
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(baseUrl);
  if (isLocal && /failed to fetch|networkerror|load failed/i.test(msg)) {
    return (
      `No se pudo conectar con ${baseUrl}. Si usas Ollama en local, asegúrate de habilitar CORS:\n` +
      `PowerShell: $env:OLLAMA_ORIGINS="*"; ollama serve\n` +
      `LM Studio: activa "Enable CORS" en Local Server.`
    );
  }
  return msg;
}

export async function listOpenAiModels(baseUrl: string): Promise<string[]> {
  const url = `${normalizeBaseUrl(baseUrl)}/models`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      ...getAuthorizationHeader(),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al consultar ${url}`);
  }
  const data = (await res.json()) as { data?: Array<{ id?: string }> };
  return (data.data ?? []).map((m) => m.id).filter((id): id is string => Boolean(id));
}

export function extractPayload(rawContent: string, fallbackLabel: string): RawAiPayload {
  const withoutThoughts = rawContent
    .replace(/<thought>[\s\S]*?<\/thought>/gi, '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
  const cleaned = stripMarkdownFences(withoutThoughts);
  try {
    const parsed = JSON.parse(cleaned) as RawAiPayload;
    if (parsed && typeof parsed.code === 'string') {
      return parsed;
    }
  } catch {
    // Try extracting the first JSON object from mixed text
    const jsonMatch = /\{[\s\S]*\}/.exec(cleaned);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as RawAiPayload;
        if (parsed && typeof parsed.code === 'string') {
          return parsed;
        }
      } catch {
        // Fall through to raw code extraction
      }
    }
  }

  const labelMatch = /^\s*(\$[a-zA-Z0-9_]+)\s*:/m.exec(cleaned);
  return {
    label: labelMatch?.[1] ?? fallbackLabel,
    code: cleaned,
    explanation: 'Bloque generado por API OpenAI-compatible.',
  };
}

async function callChatCompletion(
  options: OpenAiRequestOptions,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
): Promise<string> {
  const endpoint = `${normalizeBaseUrl(options.baseUrl)}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAuthorizationHeader(),
  };

  // Negotiate response_format gracefully: json_schema -> json_object -> plain
  const formatCandidates: Array<Record<string, unknown> | undefined> = [
    { type: 'json_schema', json_schema: AI_BLOCK_JSON_SCHEMA },
    { type: 'json_object' },
    undefined,
  ];

  let lastError = 'Sin respuesta del endpoint OpenAI-compatible.';

  for (const responseFormat of formatCandidates) {
    const body: Record<string, unknown> = {
      model: options.model,
      messages,
      temperature: options.temperature ?? 0.25,
    };
    if (responseFormat) {
      body.response_format = responseFormat;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: options.signal,
    });

    if (res.ok) {
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = json.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('El modelo devolvió una respuesta vacía.');
      }
      return content;
    }

    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `Autenticación rechazada (HTTP ${res.status}). Verifica tu API Key BYOK temporal en Ajustes.`,
      );
    }

    const errText = redactSecrets(await res.text().catch(() => ''));
    lastError = `HTTP ${res.status}: ${errText.slice(0, 240)}`;

    // Only retry with simpler response_format on client schema rejection (400 / 422)
    if (res.status !== 400 && res.status !== 422) {
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

/**
 * Generates a validated Strudel block via any OpenAI-compatible endpoint
 * (Ollama, LM Studio, llama.cpp, vLLM, OpenRouter, OpenAI, etc.) with 1 silent self-repair pass.
 */
export async function generateValidatedBlock(
  ctx: AiGenerationContext,
  options: OpenAiRequestOptions,
  ensureScope: () => Promise<void>,
): Promise<AiBlockResult> {
  const systemPrompt = buildSystemPrompt(ctx);
  const userPrompt = buildUserPrompt(ctx);
  const fallbackLabel = ctx.activeStemId ?? '$ai';

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const firstRaw = await callChatCompletion(options, messages);
  const firstPayload = extractPayload(firstRaw, fallbackLabel);
  const firstValidation = await validateStrudelCode(firstPayload.code ?? '', ensureScope);

  if (firstValidation.valid) {
    return {
      action: ctx.action,
      label: firstPayload.label ?? fallbackLabel,
      code: firstValidation.sanitizedCode,
      explanation: firstPayload.explanation ?? 'Bloque validado y listo.',
      repaired: false,
      provider: 'openai-compat',
    };
  }

  // Silent single self-repair pass with exact AST/dry-run error feedback
  messages.push(
    { role: 'assistant', content: firstRaw },
    {
      role: 'user',
      content:
        `El código generado falló la validación de Strudel con estos errores exactos:\n` +
        `${firstValidation.errors.join('\n')}\n` +
        `Corrige el bloque y devuelve SOLO el JSON válido con "label", "code" y "explanation".`,
    },
  );

  const repairedRaw = await callChatCompletion(options, messages);
  const repairedPayload = extractPayload(repairedRaw, fallbackLabel);
  const repairedValidation = await validateStrudelCode(repairedPayload.code ?? '', ensureScope);

  if (!repairedValidation.valid) {
    throw new Error(
      `El código falló incluso tras auto-reparación:\n${repairedValidation.errors.join('\n')}`,
    );
  }

  return {
    action: ctx.action,
    label: repairedPayload.label ?? fallbackLabel,
    code: repairedValidation.sanitizedCode,
    explanation: repairedPayload.explanation ?? 'Bloque auto-reparado y validado.',
    repaired: true,
    provider: 'openai-compat',
  };
}
