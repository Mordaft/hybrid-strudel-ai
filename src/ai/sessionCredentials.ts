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
