import { useEffect, useRef, useState } from "react";

/** Something that opens under a button and stays until the button, Escape or a press outside it. */
export function usePopup() {
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLElement>(null);
  const [isOpen, setOpen] = useState(false);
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
      if (event.key !== "Escape") return;
      // One press closes one thing: the inspector of the page listens too.
      event.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [isOpen]);

  return { button, popup, isOpen, close, toggle: () => (isOpen ? close() : setOpen(true)) };
}
