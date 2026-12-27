import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./Hint.module.css";

const delay = 120;
const width = 340;

/** Shows more about its children while a mouse or the keyboard rests on them. The content is only drawn then. */
export function Hint({ content, children }: { content: ReactNode; children: ReactNode }) {
  const [place, setPlace] = useState<CSSProperties>();
  // Nothing outside an open dialog is seen above it.
  const [layer, setLayer] = useState<Element>(document.body);
  const timer = useRef<number>(undefined);

  const show = (target: Element) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setLayer(target.closest("dialog") ?? document.body);
      setPlace(placeBeside(target.getBoundingClientRect()));
    }, delay);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setPlace(undefined);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!place) return;
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [place]);

  return (
    <span
      // A finger opens the link at once; there is no resting on it.
      onPointerEnter={(event) => event.pointerType !== "touch" && show(event.currentTarget)}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={(event) => event.target.matches(":focus-visible") && show(event.currentTarget)}
      onBlur={hide}
    >
      {children}
      {place &&
        createPortal(
          <div role="tooltip" className={`page ${styles.hint}`} style={place}>
            {content}
          </div>,
          layer,
        )}
    </span>
  );
}

/** Under the target, or above it in the lower half of the window. */
function placeBeside(target: DOMRect): CSSProperties {
  const left = Math.max(8, Math.min(target.left, window.innerWidth - width - 8));
  return target.top < window.innerHeight / 2
    ? { left, top: target.bottom + 8 }
    : { left, bottom: window.innerHeight - target.top + 8 };
}
