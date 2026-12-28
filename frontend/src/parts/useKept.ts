import { useEffect, useRef, useState } from "react";

/**
 * State that is still there on the next visit, in this browser, and the same in all of its tabs.
 * @param read makes a value of what is kept. That is undefined at first, and later perhaps anything: it can be older than
 *   the page, or have been changed by hand. Give the same function every time.
 */
export function useKept<T>(name: string, read: (kept: unknown) => T): [T, (change: (before: T) => T) => void] {
  const [value, setValue] = useState(() => read(stored(name)));
  const canKeep = useRef(true);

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
    const changed = next(canKeep.current ? read(stored(name)) : value);
    setValue(changed);
    try {
      localStorage.setItem(name, JSON.stringify(changed));
    } catch {
      // A browser that keeps nothing: it works until the page is closed.
      canKeep.current = false;
    }
  };
  return [value, change];
}

function stored(name: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(name) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}
