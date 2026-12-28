import { useEffect, type RefObject } from "react";
import { names } from "@/parts/walkNames";

/** Enter in the box opens the first row, also when it comes only after that. */
export function useOpensFirst(table: RefObject<HTMLElement | null>, isAskedFor: boolean) {
  useEffect(() => {
    if (isAskedFor) table.current?.querySelector<HTMLElement>(names)?.click();
  }, [table, isAskedFor]);
}
