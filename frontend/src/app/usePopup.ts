import { useEffect, useRef, useState } from "react";

/** What is open at the moment. */
let closeOpen: (() => void) | undefined;

/** Only one thing is open at a time, so whatever opens calls this first. */
export const closePopup = () => closeOpen?.();

/** Opens something of the header from a page, as if its button was pressed. */
export function openPopup(id: string) {
  const button = document.querySelector<HTMLButtonElement>(`[aria-controls="${id}"]`);
  button?.focus();
  button?.click();
}

/** Something that opens under a button and stays until the button, Escape or a press outside it. */
export function usePopup(isOpenAtFirst = false) {
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLElement>(null);
  const [isOpen, setOpen] = useState(isOpenAtFirst);
  const close = () => {
    // What is closed cannot have the focus, so whoever was in it goes on at its button.
    if (popup.current?.contains(document.activeElement)) button.current?.focus();
    setOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onPointer = ({ target }: PointerEvent) => {
      const isInside = [button, popup].some(({ current }) => current?.contains(target as Node));
      if (!isInside) close();
    };
    const onKey = (event: KeyboardEvent) => {
      // A dialog over it goes first.
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      // One press closes one thing: the opened row listens too.
      event.stopPropagation();
      close();
    };
    closeOpen = close;
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      closeOpen = undefined;
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [isOpen]);

  const toggle = () => {
    closePopup();
    setOpen(!isOpen);
  };
  return { button, popup, isOpen, close, toggle };
}
