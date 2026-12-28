/** Whoever comes for one skill finds it, and goes on there with the keyboard. */
export function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView?.({ block: "nearest" });
  element?.focus({ preventScroll: true });
}
