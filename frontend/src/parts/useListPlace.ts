import { useEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { changed } from "@/app/useAddress";
import { showGroup, showStart } from "./groupPlace";
import { openRow, showOpenRow } from "./openRow";
import { names } from "./walkNames";

/** What a reader takes for a faction of one's own. Its row stays where it was pressed. */
const taken = { affinity: null, units: null, battle: null, take: null };

/** These values of an address open or unfold something, or say what is taken. The rows stay as they are. */
const besideTheList = { open: null, compare: null, at: null, levels: null, view: null, pets: null, veterancy: null, explain: null, ...taken };

/** The steps of the history that have shown a list. */
const seen = new Set<string>();

/** For tests: the next window has no history. */
export const forgetSteps = () => seen.clear();

/**
 * With another sorting or other filters a list starts at its top, or at the place that the address names. Back finds it where it was left: the
 * browser does that by itself, and usePlaceOfWindow() after loading again.
 * @param isMeasured the rows are as high as they will be
 */
export function useListPlace(box: RefObject<HTMLElement | null>, isMeasured: boolean) {
  const { key, pathname, search, hash } = useLocation();
  // The address that a window was opened with counts as a step back too.
  const isBack = useNavigationType() === "POP";
  const list = changed(pathname + search, besideTheList) + hash;
  /** The list whose place was found. Its rows can come later than the address. */
  const shown = useRef<string>(undefined);

  useEffect(() => {
    if (!box.current || !isMeasured || !box.current.querySelector(names)) return;
    const isReturn = isBack && (seen.has(key) || shown.current !== undefined);
    seen.add(key);
    if (shown.current === list) return;
    const isFirst = shown.current === undefined;
    shown.current = list;
    if (isReturn) return;
    if (!isFirst) showStart(box.current);
    showGroup(hash.slice(1));
    // Whoever follows a link to a row finds it in view. After that only the reader scrolls.
    if (!isFirst || !new URLSearchParams(search).has("open")) return;
    showOpenRow();
    // If the page was there before its rows, the keyboard waits at the title: Arrival in Shell.tsx.
    if (document.activeElement?.tagName === "H1") openRow()?.querySelector<HTMLElement>(names)?.focus({ preventScroll: true });
  });
}
