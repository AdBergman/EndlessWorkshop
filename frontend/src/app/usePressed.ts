import { useEffect } from "react";

const mark = "data-pressed";

/** A thing that has the focus while the keyboard is in use, and not a mouse or a finger. */
export const reachedByKeyboard = `:root:not([${mark}]) :focus-visible`;

/**
 * The page is marked from a press with the mouse or a finger until the next key, and theme.css draws no ring around the focus then. Where a
 * press ends on something that cannot have the focus, such as a cell of a row, a script moves it on, and the browsers take that for the
 * keyboard.
 */
export function usePressed(): void {
  useEffect(() => {
    const root = document.documentElement;
    const press = () => root.setAttribute(mark, "");
    // Whoever copies with ⌘C or goes back with Alt and an arrow goes on as before.
    const key = ({ metaKey, ctrlKey, altKey }: KeyboardEvent) => !metaKey && !ctrlKey && !altKey && root.removeAttribute(mark);
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
      root.removeAttribute(mark);
    };
  }, []);
}
