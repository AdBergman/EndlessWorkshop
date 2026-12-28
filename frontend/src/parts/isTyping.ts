/** Whether a key goes into a field. What a page does with that key has to wait then. */
export const isTyping = ({ target }: Event) =>
  Boolean((target as Element).closest?.("input:not([type=checkbox], [type=radio]), select, textarea, [contenteditable]"));
