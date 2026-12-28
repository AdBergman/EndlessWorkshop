import { useEffect, useState, useSyncExternalStore } from "react";

/** What the browser did not take, because it is full or keeps nothing. It is here until the page is closed. */
const notKept = new Map<string, unknown>();
const listeners = new Set<() => void>();

/** False while something that a reader has changed is lost when the page is closed. */
export const useIsKept = () => useSyncExternalStore(listen, () => notKept.size === 0);

function listen(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * State that is still there on the next visit, in this browser, and the same in all of its tabs.
 * @param read makes a value of what is kept. That is undefined at first, and later perhaps anything: it can be older than
 *   the page, or have been changed by hand. Give the same function every time.
 */
export function useKept<T>(name: string, read: (kept: unknown) => T): [T, (change: (before: T) => T) => void] {
  const [value, setValue] = useState(() => read(stored(name)));

  useEffect(() => {
    // Another tab has changed it, or has cleared everything.
    const onStorage = ({ key }: StorageEvent) => {
      if (key === name || key === null) setValue(read(stored(name)));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [name, read]);

  const change = (next: (before: T) => T) => {
    // On top of what is kept now: a tab that slept has not heard of the others.
    const changed = next(read(stored(name)));
    setValue(changed);
    try {
      localStorage.setItem(name, JSON.stringify(changed));
      notKept.delete(name);
    } catch {
      notKept.set(name, changed);
    }
    listeners.forEach((tell) => tell());
  };
  return [value, change];
}

function stored(name: string): unknown {
  if (notKept.has(name)) return notKept.get(name);
  try {
    return JSON.parse(localStorage.getItem(name) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}
