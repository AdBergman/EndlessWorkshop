import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** How to know a link, a button or a list to choose from again, once the page has been drawn anew. */
interface Pressed {
  tag: string;
  says: string;
  /** Several can say the same, such as two units with one name. */
  number: number;
}

/** What led away from each step of the history, by the key of the step. */
const pressedAt = new Map<string, Pressed>();

const stepOfHistory = () => (window.history.state as { key?: string } | null)?.key ?? "default";

const wordsOf = (one: Element) => [one.getAttribute("href"), one.getAttribute("aria-label") ?? one.textContent].join(" ");
const allLike = ({ tag, says }: Omit<Pressed, "number">) => [...document.querySelectorAll<HTMLElement>(tag)].filter((one) => wordsOf(one) === says);

function remember({ target }: Event) {
  const pressed = target instanceof Element && target.closest("a, button, select");
  if (!pressed) return;
  const step = stepOfHistory();
  const like = { tag: pressed.localName, says: wordsOf(pressed) };
  const number = allLike(like).indexOf(pressed as HTMLElement);
  // A press that leads to a new step does it at once.
  setTimeout(() => stepOfHistory() !== step && pressedAt.set(step, { ...like, number }));
}

/**
 * Whoever goes back finds the keyboard where they left: at the link, the row or the button that led away. The page itself knows only its
 * title, or a part that the address names.
 */
export function useWayBack(): void {
  const { key } = useLocation();
  const isBack = useNavigationType() === "POP";

  useEffect(() => {
    const presses = ["click", "change"];
    presses.forEach((press) => document.addEventListener(press, remember, true));
    return () => presses.forEach((press) => document.removeEventListener(press, remember, true));
  }, []);

  useEffect(() => {
    const pressed = isBack ? pressedAt.get(key) : undefined;
    return pressed && lookFor(pressed);
  }, [key, isBack]);
}

/** How long the page may still move the keyboard by itself after that. */
const calm = 1000;
const acts = ["wheel", "touchstart", "pointerdown", "keydown"];

/** Its row can come later than the page. Whoever does something first is left alone. */
function lookFor(pressed: Pressed): () => void {
  let timer: number | undefined;
  const look = () => {
    if (!isAtTitle(document.activeElement)) return;
    const target = allLike(pressed)[pressed.number];
    if (!target) return;
    const fold = target.closest("details:not([open])");
    fold?.setAttribute("open", "");
    // The browser and the tables find their old place by themselves. A fold, a panel and a list at the side do not.
    target.focus({ preventScroll: true });
    if (fold) target.scrollIntoView?.({ block: "nearest" });
    showInItsBox(target);
    timer ??= window.setTimeout(stop, calm);
  };
  const changes = new MutationObserver(look);
  const stop = () => {
    clearTimeout(timer);
    changes.disconnect();
    document.removeEventListener("focusin", look);
    acts.forEach((act) => window.removeEventListener(act, stop, true));
  };
  changes.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("focusin", look);
  acts.forEach((act) => window.addEventListener(act, stop, true));
  look();
  return stop;
}

/** Where something around it scrolls by itself. The window stays where it is. */
function showInItsBox(target: HTMLElement): void {
  let box = target.parentElement;
  while (box && !["auto", "scroll"].includes(getComputedStyle(box).overflowY)) box = box.parentElement;
  if (!box || box === document.body) return;
  const [its, seen] = [target.getBoundingClientRect(), box.getBoundingClientRect()];
  if (its.top < seen.top || its.bottom > seen.bottom) box.scrollTop += its.top - seen.top - (seen.height - its.height) / 2;
}

/** Nobody has the keyboard, or something that only a script brings it to. */
const isAtTitle = (focused: Element | null) => !focused || focused === document.body || (focused as HTMLElement).tabIndex < 0;
