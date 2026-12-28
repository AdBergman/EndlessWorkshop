const left = new Set<string>();

/**
 * A ref for what can be drawn anew while the keyboard is on it, because a press leads to another part of the page with a line of the same
 * kind. The keyboard goes on at the new one with the same name.
 */
export function keepsFocus(name: string) {
  let last: HTMLElement | null = null;
  return (element: HTMLElement | null) => {
    if (element) {
      last = element;
      if (left.delete(name)) element.focus({ preventScroll: true });
    } else if (last && document.activeElement === last) {
      left.add(name);
      // The new one comes at once or not at all.
      queueMicrotask(() => left.delete(name));
    }
  };
}
