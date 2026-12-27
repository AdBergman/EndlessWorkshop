import { useState } from "react";

/** State that is still there on the next visit, in this browser. */
export function useKept<T>(name: string, start: T): [T, (value: T) => void] {
  const [value, setValue] = useState(() => read(name, start));
  const keep = (next: T) => {
    setValue(next);
    try {
      localStorage.setItem(name, JSON.stringify(next));
    } catch {
      // A browser that keeps nothing: it works until the page is closed.
    }
  };
  return [value, keep];
}

function read<T>(name: string, start: T): T {
  try {
    const kept = localStorage.getItem(name);
    return kept ? (JSON.parse(kept) as T) : start;
  } catch {
    return start;
  }
}
