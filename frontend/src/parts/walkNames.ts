import type { KeyboardEvent } from "react";

/** Names that open the panel, and names of things that have no more to show than what stands there. */
export const names = "[data-opens], [data-name]";

/** Down and Up go from name to name, across the groups of a table and the branches of a tree. For the element around them. */
export function walkNames(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  const name = event.target as HTMLElement;
  // A field and a button keep their arrows, and with a second key an arrow does something else.
  if (!step || !name.matches(names) || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
  // Nothing scrolls by the key itself, also not at the last name.
  event.preventDefault();
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>(names)];
  const next = all[all.indexOf(name) + step];
  (next?.closest("th, td, article") ?? next)?.scrollIntoView?.({ block: "nearest" });
  next?.focus({ preventScroll: true });
}

/** Down from a field above them to the first name. For the element around both. */
export function intoNames(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowDown" || !(event.target instanceof HTMLInputElement)) return;
  event.preventDefault();
  event.currentTarget.querySelector<HTMLElement>(names)?.focus();
}
