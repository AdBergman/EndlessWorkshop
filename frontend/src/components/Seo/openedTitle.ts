import { useSyncExternalStore } from "react";

/** The title of what is open on the page. The page itself writes it: two titles in the head would leave the first one in the tab. */
let opened: string | undefined;
const listeners = new Set<() => void>();

export function setOpenedTitle(title: string | undefined) {
  opened = title;
  listeners.forEach((listener) => listener());
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useOpenedTitle = () => useSyncExternalStore(listen, () => opened);
