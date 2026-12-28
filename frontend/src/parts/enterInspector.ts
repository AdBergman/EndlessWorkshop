/** The keyboard goes to the name in the panel, and a reader goes on from there. */
export function enterInspector() {
  const panel = document.querySelector("[data-inspector]");
  const name = panel?.querySelector("h2");
  if (!panel || !name) return;
  panel.scrollTop = 0;
  // Only a script brings the keyboard there, not the Tab key.
  name.tabIndex = -1;
  name.focus();
}
