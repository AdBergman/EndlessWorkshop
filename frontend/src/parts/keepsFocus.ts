const left = new Set<string>();

/** How long the other part of the page may take, in milliseconds. After that nobody expects the keyboard there. */
const patience = 3000;

/**
 * A ref for what can be drawn anew while the keyboard is on it, because a press leads to another part of the page with a line of the same
 * kind. The keyboard goes on at the new one with the same name, unless it is somewhere else by then.
 */
export function keepsFocus(name: string) {
  let last: HTMLElement | null = null;
  return (element: HTMLElement | null) => {
    if (element) {
      last = element;
      if (left.delete(name) && document.activeElement === document.body) element.focus({ preventScroll: true });
    } else if (last && document.activeElement === last) {
      left.add(name);
      setTimeout(() => left.delete(name), patience);
    }
  };
}
