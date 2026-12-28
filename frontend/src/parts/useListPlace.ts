import { useEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { changed } from "@/app/useAddress";
import { keepForReload, keptBefore } from "./forReload";
import { showGroup, showStart } from "./groupPlace";
import { names } from "./walkNames";

/** These values of an address open or unfold something. The rows stay as they are. */
const besideTheList = { open: null, compare: null, at: null, view: null, pets: null };

/** Where every step of the history left its list. */
const places = new Map(keptBefore<[string, { top: number; left: number }][]>("lists"));
keepForReload("lists", () => [...places]);

/** For tests: the next window has no history. */
export const forgetPlaces = () => places.clear();

/**
 * Back finds a list where it was left. With another sorting or other filters it starts at its top, or at the place that the address
 * names. On a phone the page scrolls: there the browser itself finds the way back, and usePlaceOfWindow() after loading again.
 * @param isMeasured the rows are as high as they will be
 * @param letGo called when the rows have moved because of this
 */
export function useListPlace(box: RefObject<HTMLDivElement | null>, isMeasured: boolean, letGo: () => void) {
  const { key, pathname, search, hash } = useLocation();
  // The address that a window was opened with counts as a step back too, and so does one that somebody types over another.
  const isBack = useNavigationType() === "POP";
  const list = changed(pathname + search, besideTheList) + hash;
  // Those two have the same key.
  const step = `${key} ${list}`;
  /** The list whose place was found. Its rows can come later than the address. */
  const shown = useRef<string>(undefined);

  const keep = () => {
    if (box.current && shown.current === list) places.set(step, { top: box.current.scrollTop, left: box.current.scrollLeft });
  };

  useEffect(() => {
    if (!box.current || !isMeasured) return;
    if (shown.current !== list && box.current.querySelector(names)) {
      const isFirst = shown.current === undefined;
      const place = isBack ? places.get(step) : undefined;
      shown.current = list;
      letGo();
      if (place) {
        box.current.scrollTop = place.top;
        box.current.scrollLeft = place.left;
      } else {
        // The place of the page itself is not ours in a window that has just come.
        if (!isBack || !isFirst) showStart(box.current);
        showGroup(hash.slice(1));
        // Whoever follows a link to a row finds it in view. After that only the reader scrolls. The row that a panel shows by itself
        // stays where it is: something above the list may be what the link is for.
        if (isFirst && new URLSearchParams(search).has("open")) box.current.querySelector("tr[aria-current], [aria-current] button")?.scrollIntoView?.({ block: "nearest" });
      }
    }
    keep();
  });

  return keep;
}
