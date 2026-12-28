/** The keyboard goes to the name in the panel, or to the box that asks for one, and a reader goes on from there. */
export function enterInspector() {
  const panel = document.querySelector("[data-inspector]");
  const start = panel?.querySelector<HTMLElement>("h2, input");
  if (!panel || !start) return;
  panel.scrollTop = 0;
  // Only a script brings the keyboard to a name, not the Tab key.
  if (start instanceof HTMLHeadingElement) start.tabIndex = -1;
  start.focus();
}
