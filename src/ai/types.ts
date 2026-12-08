export type AiAction = 'generate' | 'mutate' | 'append';

export interface AiGenerationContext {
  action: AiAction;
  prompt: string;
  bpm: number;
  key: string;
  swing: number;
  existingCode: string;
  activeStemId: string | null;
  availableBanks: string[];
  customSynths: Array<{ soundName: string; params: string[] }>;
}

export interface AiBlockResult {
  action: AiAction;
  label: string;
  code: string;
  explanation: string;
  knobDefaults?: Partial<Record<string, number>>;
  repaired?: boolean;
  provider: 'openai-compat' | 'algo-fallback';
}

export interface StrudelValidationResult {
  valid: boolean;
  sanitizedCode: string;
  eventCount: number;
  errors: string[];
  warnings: string[];
}
