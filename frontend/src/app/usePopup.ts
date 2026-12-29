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

/** The press that closes something does only that: it does not open the row that it falls on as well. */
function swallowClick() {
  const swallow = (event: MouseEvent) => {
    // One from the keyboard is a press of its own.
    if (event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener("click", swallow, { capture: true, once: true });
  // A finger that goes on to scroll makes no click, and the next press counts again.
  document.addEventListener("pointerdown", () => document.removeEventListener("click", swallow, true), { capture: true, once: true });
}

interface PopupOptions {
  isOpenAtFirst?: boolean;
  /** Where a reader goes on in the page with the popup in mind: the press that closes it counts there as well. */
  letsPressThrough?: true;
}

/** Something that opens under a button and stays until the button, Escape or a press outside it. */
export function usePopup({ isOpenAtFirst = false, letsPressThrough }: PopupOptions = {}) {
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
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Element;
      if ([button, popup].some(({ current }) => current?.contains(target))) return;
      close();
      // The other buttons of the bar work at once, as in every menu bar.
      if (!letsPressThrough && !target.closest(".site-bar")) swallowClick();
    };
    const onKey = (event: KeyboardEvent) => {
      // A dialog over it goes first.
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      // One press closes one thing: the opened row listens too.
      event.stopPropagation();
      close();
      button.current?.focus();
    };
    closeOpen = close;
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      closeOpen = undefined;
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [isOpen, letsPressThrough]);

  const toggle = () => {
    closePopup();
    setOpen(!isOpen);
  };
  return { button, popup, isOpen, close, toggle };
}
