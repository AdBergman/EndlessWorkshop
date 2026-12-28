/** The keyboard goes to the name in the panel, to the box that asks for one, or to the panel itself while it has neither. */
export function enterInspector() {
  const panel = document.querySelector<HTMLElement>("[data-inspector]");
  if (!panel) return;
  const start = panel.querySelector<HTMLElement>("h2, input") ?? panel;
  panel.scrollTop = 0;
  // Only a script brings the keyboard to a name, not the Tab key.
  if (!(start instanceof HTMLInputElement)) start.tabIndex = -1;
  start.focus();
}
