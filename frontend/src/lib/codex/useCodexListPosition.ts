import { useLayoutEffect, useRef } from "react";

/** On wide screens the detail pane scrolls; on small screens the whole page does. */
function getScroller(pane: HTMLElement): HTMLElement {
    const { overflowY } = window.getComputedStyle(pane);
    if (overflowY === "auto" || overflowY === "scroll") return pane;

    return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

/**
 * Opening an entry starts at its top, and going back to the list returns to the row
 * the reader left. List and entry share one scroller, so the browser cannot do this itself.
 */
export function useCodexListPosition(listKey: string, selectedEntryKey: string | null) {
    const detailPaneRef = useRef<HTMLElement>(null);
    const listPositionRef = useRef({ listKey, top: 0 });

    useLayoutEffect(() => {
        const pane = detailPaneRef.current;
        if (!pane) return;

        const scroller = getScroller(pane);

        if (selectedEntryKey) {
            // Never move down: a reader who still sees the page header keeps seeing it.
            const paneTop = scroller === pane ? 0 : pane.getBoundingClientRect().top + scroller.scrollTop;
            scroller.scrollTop = Math.min(scroller.scrollTop, paneTop);
            return;
        }

        const remembered = listPositionRef.current;
        if (remembered.listKey === listKey) {
            scroller.scrollTop = remembered.top;
        } else {
            listPositionRef.current = { listKey, top: 0 };
            scroller.scrollTop = 0;
        }

        // Scroll events do not bubble, but capturing on the window sees both scrollers.
        const rememberListPosition = () => {
            const currentPane = detailPaneRef.current;
            if (currentPane) listPositionRef.current = { listKey, top: getScroller(currentPane).scrollTop };
        };

        window.addEventListener("scroll", rememberListPosition, { capture: true, passive: true });
        return () => window.removeEventListener("scroll", rememberListPosition, { capture: true });
    }, [listKey, selectedEntryKey]);

    return detailPaneRef;
}
