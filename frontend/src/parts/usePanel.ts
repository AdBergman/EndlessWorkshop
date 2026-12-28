import { useRef, useState } from "react";
import { useAddress } from "@/app/useAddress";
import { useMedia } from "./useMedia";

interface Row {
  ref: { key: string };
}

/**
 * The panel with the details of one row. What is opened stands in the address. In a wide window the panel stands beside the
 * table and shows the first row until one is opened; in a narrow one it covers the page.
 * @param rows everything that can be opened. Undefined while it is on the way
 * @param first what it shows at the start. Null: it stays closed until a row is opened
 */
export function usePanel<Thing extends Row>(rows: Thing[] | undefined, first: Thing | undefined | null) {
  const { params, go, back, stepState } = useAddress();
  // Too narrow for the panel beside the table. The same width as in TablePage.module.css.
  const covering = useMedia("(max-width: 1220px)");
  const [isWanted, setWanted] = useState(first !== null);
  const openButton = useRef<HTMLButtonElement>(null);

  const openKey = params.get("open");
  const shown = openKey ? rows?.find((row) => row.ref.key === openKey) : !covering && isWanted ? (first ?? undefined) : undefined;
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
    /** The panel knows the way back to what it showed before. */
    open: (key: string) => go({ open: key }, { hasOneBefore: shown !== undefined }),
    toggle: () => (isOpen ? close() : setWanted(true)),
    covering,
    /** For the button that calls toggle. A narrow window has none. */
    openButton,
    onBack: hasOneBefore(stepState) ? back : undefined,
    onClose: close,
  };
}

const hasOneBefore = (state: unknown) => (state as { hasOneBefore?: boolean } | null)?.hasOneBefore === true;
