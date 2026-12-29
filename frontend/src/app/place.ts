import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** The name at the top of a page. The keyboard begins there when somebody goes from one such page to the next. */
export const titleId = "title";

/** Brings a part of the page to the top, opened if it is folded. The keyboard goes on from there. False: there is no such part. */
export function showPlace(id: string): boolean {
  const heading = document.getElementById(id);
  if (!heading) return false;
  // A part that is folded can stand in another one.
  for (let fold = heading.closest("details"); fold; fold = fold.parentElement?.closest("details") ?? null) fold.open = true;
  heading.scrollIntoView?.();
  heading.focus({ preventScroll: true });
  return true;
}

/**
 * Shows the place of the address, "#actions", as soon as it is on the page. Without one a new page begins at its top, unless
 * the link says `stays`: then the address only follows what the reader has done on the page.
 *
 * @param row that the address opens in a list, which is a place too
 */
export function usePlaceOfAddress(isThere: boolean, row?: string | null): void {
  const { pathname, search, hash, key, state } = useLocation();
  const { stays = false, staysInList = false } = (state ?? {}) as { stays?: true; staysInList?: boolean };
  // The address that a window was opened with counts as a step back too, and is called "default".
  const isBack = useNavigationType() === "POP";
  const isFirst = key === "default";
  const waited = useRef(false);
  const shown = useRef("");

  const place = row || hash.slice(1);
  // What is explained at the foot of a page goes there by itself.
  const isExplained = new URLSearchParams(search).has("explain");

  useEffect(() => {
    if (place && !isThere) {
      waited.current = true;
      return;
    }
    // A change of a filter alone moves nothing.
    if (shown.current === `${pathname}#${place}`) return;
    shown.current = `${pathname}#${place}`;
    if (stays || isExplained) return;
    // Going back, the browser finds the old place by itself, unless the page had to be loaded first.
    if (isBack && !waited.current && !isFirst) return;
    if (place && showPlace(place)) return;
    if (isBack) return;
    document.documentElement.scrollTop = 0;
    if (!staysInList) document.getElementById(titleId)?.focus({ preventScroll: true });
  }, [isThere, pathname, place, isExplained, stays, staysInList, isBack, isFirst]);
}

/** The part a reader has reached. */
export function usePartInView(ids: string[]): string | undefined {
  return useSyncExternalStore(onMove, () => partInView(ids)) ?? ids[0];
}

/** For useSyncExternalStore: the reader has scrolled, or the window has another size. */
function onMove(tell: () => void) {
  window.addEventListener("scroll", tell, { passive: true });
  window.addEventListener("resize", tell);
  return () => {
    window.removeEventListener("scroll", tell);
    window.removeEventListener("resize", tell);
  };
}

function partInView(ids: string[]): string | undefined {
  const headings = ids.map((id) => document.getElementById(id)).filter((heading) => !!heading);
  const isAtEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (isAtEnd) {
    // The last parts cannot reach the top, so there the one that was asked for counts.
    const asked = headings.find(({ id }) => `#${id}` === window.location.hash);
    const here = asked && asked.getBoundingClientRect().top > 0 ? asked : headings.at(-1);
    // Folded parts are a few lines, and nobody reads the last of them.
    if (!here?.closest("details:not([open])")) return here?.id;
  }
  return headings.findLast((heading) => heading.getBoundingClientRect().top <= parseFloat(getComputedStyle(heading).scrollMarginTop) + 2)?.id;
}
