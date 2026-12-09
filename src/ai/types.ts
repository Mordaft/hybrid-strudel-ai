export type AiAction = 'generate' | 'mutate' | 'append';

export interface AiBankContext {
  id: string;
  sounds: string[];
  source: string;
}

export interface AiCustomSynthContext {
  soundName: string;
  name?: string;
  params: string[];
}

export interface AiGenerationContext {
  action: AiAction;
  prompt: string;
  bpm: number;
  key: string;
  swing: number;
  existingCode: string;
  activeStemId: string | null;
  availableBanks: string[];
  bankDetails?: AiBankContext[];
  customSynths: AiCustomSynthContext[];
}

export interface AiBlockResult {
  action: AiAction;
  label: string;
  code: string;
  explanation: string;
  knobDefaults?: Partial<Record<string, number>>;
  repaired?: boolean;
  provider: 'openai-compat' | 'webllm' | 'algo-fallback';
}

export interface StrudelValidationResult {
  valid: boolean;
  sanitizedCode: string;
  eventCount: number;
  errors: string[];
  warnings: string[];
}
