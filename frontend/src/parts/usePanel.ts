import { useRef, useState } from "react";
import { useAddress } from "@/app/useAddress";
import { enterInspector } from "./enterInspector";
import { useMedia } from "./useMedia";

interface Row {
  ref: { key: string };
}

/**
 * The panel with the details of one row. What is opened stands in the address. In a wide window the panel stands beside the
 * table and shows the first row until one is opened; in a narrow one it covers the page.
 * @param rows everything that can be opened. Undefined while it is on the way
 * @param first false: the panel stays closed until a row is opened
 */
export function usePanel<Thing extends Row>(rows: Thing[] | undefined, first: Thing | undefined | false) {
  const { params, go, adjust, back, stepState } = useAddress();
  // Too narrow for the panel beside the table. The same width as in TablePage.module.css.
  const covering = useMedia("(max-width: 1220px)");
  const [isWanted, setWanted] = useState(first !== false);
  const openButton = useRef<HTMLButtonElement>(null);

  const openKey = params.get("open");
  const shown = openKey ? rows?.find((row) => row.ref.key === openKey) : (!covering && isWanted && first) || undefined;
  const isGone = openKey !== null && !shown && rows !== undefined;
  // Its place is kept while the rows are on the way, or the table would jump when they come.
  const isComing = !rows && !covering && (isWanted || openKey !== null);
  const isOpen = shown !== undefined || isGone || isComing;

  const close = () => {
    setWanted(false);
    if (openKey) go({ open: null });
  };
  return {
    shown,
    /** The address asks for something that is not there. */
    isGone,
    isOpen,
    open: (key: string) => {
      if (key === shown?.ref.key) {
        // Nothing new to go back from. Whoever presses again wants to go in.
        adjust({ open: key });
        enterInspector();
      } else {
        // The panel knows the way back to what it showed before.
        go({ open: key }, { hasOneBefore: shown !== undefined });
      }
    },
    toggle: () => (isOpen ? close() : setWanted(true)),
    covering,
    /** For the button that calls toggle. A narrow window has none. */
    openButton,
    onBack: hasOneBefore(stepState) ? back : undefined,
    onClose: close,
  };
}

const hasOneBefore = (state: unknown) => (state as { hasOneBefore?: boolean } | null)?.hasOneBefore === true;
