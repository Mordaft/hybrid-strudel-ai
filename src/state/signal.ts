/**
 * Minimal zero-dependency reactive primitives for hardware-style DOM updates.
 * Keeps high-frequency audio/canvas reads outside the DOM while driving crisp UI updates.
 */

export type Listener<T> = (value: T) => void;
export type Unsubscribe = () => void;

export interface ReadonlySignal<T> {
  readonly value: T;
  get(): T;
  subscribe(listener: Listener<T>, emitImmediately?: boolean): Unsubscribe;
}

export interface Signal<T> extends ReadonlySignal<T> {
  set(next: T): void;
  update(updater: (prev: T) => T): void;
}

export function createSignal<T>(initial: T): Signal<T> {
  let current = initial;
  const listeners = new Set<Listener<T>>();

  const notify = (): void => {
    for (const listener of listeners) {
      listener(current);
    }
  };

  return {
    get value(): T {
      return current;
    },
    get(): T {
      return current;
    },
    set(next: T): void {
      if (Object.is(current, next)) return;
      current = next;
      notify();
    },
    update(updater: (prev: T) => T): void {
      const next = updater(current);
      if (Object.is(current, next)) return;
      current = next;
      notify();
    },
    subscribe(listener: Listener<T>, emitImmediately = false): Unsubscribe {
      listeners.add(listener);
      if (emitImmediately) {
        listener(current);
      }
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function createComputed<T, D extends readonly ReadonlySignal<unknown>[]>(
  deps: D,
  compute: () => T,
): ReadonlySignal<T> {
  const sig = createSignal<T>(compute());
  for (const dep of deps) {
    dep.subscribe(() => {
      sig.set(compute());
    });
  }
  return {
    get value(): T {
      return sig.value;
    },
    get: sig.get,
    subscribe: sig.subscribe,
  };
}
