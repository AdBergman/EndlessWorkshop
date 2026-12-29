import { useSyncExternalStore } from "react";
import { keepForReload, keptBefore } from "@/parts/forReload";

/**
 * The folded parts that are open, by their places. Who opens the heroes of one faction finds those of the next open too, and all of it as it
 * was on the way back from another page. They are here until the window is closed.
 */
let open: readonly string[] = keptBefore<string[]>("faction parts") ?? [];
keepForReload("faction parts", () => open);

const readers = new Set<() => void>();
function keep(parts: readonly string[]) {
  open = parts;
  readers.forEach((tell) => tell());
}

export function setPartOpen(id: string, isOpen: boolean) {
  if (open.includes(id) !== isOpen) keep(isOpen ? [...open, id] : open.filter((one) => one !== id));
}

export const closeAllParts = () => keep([]);

export const useOpenParts = () =>
  useSyncExternalStore(
    (tell) => {
      readers.add(tell);
      return () => readers.delete(tell);
    },
    () => open,
  );
