import { useRef, useState } from "react";
import { titleOfRow, type Titled } from "@/app/titles";
import { useAddress } from "@/app/useAddress";
import { enterInspector } from "./enterInspector";
import { useMedia } from "./useMedia";

/**
 * The panel with the details of one row. What is opened stands in the address. In a wide window the panel stands beside the
 * table and shows the first row until one is opened; in a narrow one it covers the page.
 * @param rows everything that can be opened. Undefined while it is on the way
 * @param first false: the panel stays closed until a row is opened
 */
export function usePanel<Thing extends Titled>(rows: Thing[] | undefined, first: Thing | undefined | false) {
  const { params, go, adjust, back, stepState } = useAddress();
  // Too narrow for the panel beside the table. The same width as in TablePage.module.css.
  const covering = useMedia("(max-width: 1220px)");
  const [isWanted, setWanted] = useState(first !== false);
  const openButton = useRef<HTMLButtonElement>(null);

  const openKey = params.get("open");
  const shown = openKey ? rows?.find((row) => row.ref.key === openKey) : (!covering && isWanted && first) || undefined;
  const gone = openKey && !shown && rows ? openKey : undefined;
  // Its place is kept while the rows are on the way, or the table would jump when they come.
  const isComing = !rows && !covering && (isWanted || openKey !== null);
  const isOpen = shown !== undefined || gone !== undefined || isComing;

  const close = () => {
    setWanted(false);
    if (openKey) go({ open: null });
  };
  return {
    shown,
    /** For the tab. Not for the first row, which nobody has opened. */
    title: rows && shown && openKey ? titleOfRow(shown, rows) : undefined,
    /** What the address asks for, when it is not there. */
    gone,
    isOpen,
    open: (key: string) => {
      if (key === shown?.ref.key) {
        // Nothing new to go back from. Whoever presses again wants to go in.
        adjust({ open: key });
        enterInspector();
      } else {
        // The panel knows the way back to what it showed before.
        go({ open: key }, shown && fromPanel);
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

export type Panel<Thing extends Titled> = ReturnType<typeof usePanel<Thing>>;

/** The state of a step from one panel to the next: the new one has a way back. For a link in a panel to what its page shows itself. */
export const fromPanel = { hasOneBefore: true };
const hasOneBefore = (state: unknown) => (state as Partial<typeof fromPanel> | null)?.hasOneBefore === true;
