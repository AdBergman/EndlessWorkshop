import { useEffect } from "react";
import { keepForReload, keptBefore } from "@/parts/forReload";

interface Place {
  /** Which step of the history it was. */
  address: string;
  key: string | undefined;
  top: number;
  /** The last thing with an id above it, and how far it was from the top of the window. What stands before it can have another height now. */
  near?: { id: string; top: number };
}

const stepOfHistory = () => ({ address: location.href, key: (history.state as { key?: string } | null)?.key });

const isInFlow = (element: Element | null): boolean =>
  !element || (!["sticky", "fixed"].includes(getComputedStyle(element).position) && isInFlow(element.parentElement));

function placeNow(): Place {
  const near = [...document.querySelectorAll("main [id]")].findLast(
    (one) => one.getClientRects().length > 0 && one.getBoundingClientRect().top <= 0 && isInFlow(one),
  );
  return { ...stepOfHistory(), top: window.scrollY, near: near && { id: near.id, top: near.getBoundingClientRect().top } };
}

/**
 * A window that is loaded again shows the place where it was. The browser alone looks for it too early: the page is still short then, and
 * its footer would hold the window at the lower end while everything else comes.
 */
export function usePlaceOfWindow(): void {
  useEffect(() => {
    const left = keptBefore<Place>("window");
    const { address, key } = stepOfHistory();
    let sought = left?.address === address && left.key === key ? left : undefined;
    const stopLooking = sought && lookFor(sought, () => (sought = undefined));
    // An address that is typed again takes over what the window before it has set.
    if (!sought) history.scrollRestoration = "auto";
    const forget = keepForReload("window", () => {
      history.scrollRestoration = "manual";
      // Whoever loads it again at once still wants the same place.
      return sought ?? placeNow();
    });
    // It was only put aside, and comes back as it was.
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) history.scrollRestoration = "auto";
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      stopLooking?.();
      forget();
      window.removeEventListener("pageshow", onShow);
    };
  }, []);
}

/** How long nothing may move before the page is as it will be. */
const calm = 1000;
const acts = ["wheel", "touchstart", "pointerdown", "keydown", "popstate"];

/** Goes there as soon as the page is long enough, and stays there while it still grows. Whoever does something first is left alone. */
function lookFor({ top, near }: Place, onEnd: () => void): () => void {
  let timer: number | undefined;
  const go = () => {
    clearTimeout(timer);
    const mark = near && document.getElementById(near.id);
    const wanted = mark?.getClientRects().length ? mark.getBoundingClientRect().top + window.scrollY - near!.top : top;
    if (wanted > document.documentElement.scrollHeight - window.innerHeight + 1) return;
    if (Math.abs(window.scrollY - wanted) > 1) window.scrollTo({ top: wanted, behavior: "instant" });
    // Without the mark something is still on its way.
    if (mark || !near) timer = window.setTimeout(stop, calm);
  };
  const sizes = new ResizeObserver(go);
  const stop = () => {
    clearTimeout(timer);
    sizes.disconnect();
    window.removeEventListener("scroll", go);
    acts.forEach((act) => window.removeEventListener(act, stop, true));
    // From here on, Back is the business of the browser again.
    history.scrollRestoration = "auto";
    onEnd();
  };
  sizes.observe(document.body);
  // The page itself goes to what its address names when that is there.
  window.addEventListener("scroll", go);
  acts.forEach((act) => window.addEventListener(act, stop, true));
  return stop;
}
