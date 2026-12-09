/**
 * Strictly RAM-only ephemeral API key store.
 *
 * Security invariants:
 * - NEVER written to localStorage, sessionStorage, IndexedDB, cookies, or URLs.
 * - NEVER exposed on globalThis/window or passed to dynamic plugin contexts.
 * - Automatically wiped on pagehide / beforeunload and via explicit user clear.
 */

let ephemeralApiKey = '';
const listeners = new Set<(hasKey: boolean) => void>();

function notify(): void {
  const has = ephemeralApiKey.length > 0;
  for (const listener of listeners) {
    listener(has);
  }
}

export function setSessionApiKey(rawKey: string): void {
  ephemeralApiKey = rawKey.trim();
  notify();
}

export function clearSessionApiKey(): void {
  ephemeralApiKey = '';
  notify();
}

export function hasSessionApiKey(): boolean {
  return ephemeralApiKey.length > 0;
}

export function getMaskedKeyPreview(): string {
  if (!ephemeralApiKey) return '';
  if (ephemeralApiKey.length <= 8) return '••••••••';
  return `${ephemeralApiKey.slice(0, 4)}••••${ephemeralApiKey.slice(-4)}`;
}

export function getAuthorizationHeader(): Record<string, string> {
  if (!ephemeralApiKey) return {};
  return { Authorization: `Bearer ${ephemeralApiKey}` };
}

/**
 * Strips any accidental echo of the active RAM API key or Bearer/sk- tokens
 * before displaying diagnostic or error messages in the UI or console.
 */
export function redactSecrets(input: string): string {
  let out = input;
  if (ephemeralApiKey) {
    out = out.split(ephemeralApiKey).join('[REDACTED_KEY]');
  }
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[REDACTED]');
  out = out.replace(/\b(sk|gsk|or)-[A-Za-z0-9_-]{10,}\b/g, '$1-[REDACTED]');
  return out;
}

export function subscribeSessionKeyStatus(listener: (hasKey: boolean) => void): () => void {
  listeners.add(listener);
  listener(hasSessionApiKey());
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', clearSessionApiKey);
  window.addEventListener('beforeunload', clearSessionApiKey);
}
