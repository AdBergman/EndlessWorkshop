/** False when the browser does not allow it. */
export async function copyText(text: Promise<string>): Promise<boolean> {
  try {
    // Safari allows it only at the press itself, so it gets the promise of the text at once.
    const blob = text.then((words) => new Blob([words], { type: "text/plain" }));
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    return true;
  } catch {
    return false;
  }
}
