import { useEffect, useLayoutEffect, useRef } from "react";
import { useNavigationType } from "react-router-dom";
import { titleOfRow, type Titled } from "@/app/titles";
import { useAddress, type OpenedAt } from "@/app/useAddress";
import { isTyping } from "./isTyping";
import { openRow, showOpenRow } from "./openRow";

/** The row whose details are open. It stands in the address. */
export interface Opened<Thing> {
  shown?: Thing;
  /** What the address asks for, when it is not there. */
  gone?: string;
  /** For the tab. */
  title?: string;
  /** Opens the details of one row in place of the one before. For the open one it closes them. */
  open: (key: string) => void;
  close: () => void;
}

interface Row {
  ref: { key: string; name: string };
}

/** @param rows everything that can be opened. Undefined while it is on the way */
export function useOpened<Thing extends Titled>(rows: Thing[] | undefined): Opened<Thing> {
  const opened = useOpenedAt(useAddress(), rows);
  return { ...opened, title: rows && opened.shown && titleOfRow(opened.shown, rows) };
}

/** The same for rows that no address leads to. The tab does not name what is open then. */
export function useOpenedAt<Thing extends Row>({ params, go }: OpenedAt, rows: Thing[] | undefined): Opened<Thing> {
  const openKey = params.get("open") ?? undefined;
  const shown = openKey ? rows?.find((row) => row.ref.key === openKey) : undefined;
  const close = () => go({ open: null });
  useKeyboard(openKey, close);
  return {
    shown,
    gone: openKey && !shown && rows ? openKey : undefined,
    open: (key) => go({ open: key === openKey ? null : key }),
    close,
  };
}

/** Escape closes the details. Whoever has the keyboard in them does not lose it. */
function useKeyboard(openKey: string | undefined, close: () => void) {
  const isBack = useNavigationType() === "POP";
  const last = useRef<{ key?: string; row: Element | null }>({ key: openKey, row: null });

  useLayoutEffect(() => {
    const { key, row } = last.current;
    const open = openRow();
    last.current = { key: openKey, row: open ?? row };
    // Whoever has pressed the name of a row is still there. After Back, useWayBack() knows where the reader was.
    if (key === openKey || isBack || document.activeElement !== document.body) return;
    // A link in the details leads to another row, and closing leads back to their own.
    if (openKey) showOpenRow();
    const name = (openKey ? open : row)?.querySelector<HTMLElement>("[data-opens]");
    const heading = document.querySelector<HTMLElement>("[data-details] h2");
    if (heading) heading.tabIndex = -1;
    const target = [name, heading, document.querySelector<HTMLElement>("[data-opens]")].find((one) => one?.isConnected);
    target?.focus();
  });

  useEffect(() => {
    if (!openKey) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      // A field takes the key itself, but not the empty one of details that have nothing else to show.
      const field = event.target as HTMLInputElement;
      if (isTyping(event) && !(field.closest("[data-details]") && field.value === "")) return;
      close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
}
