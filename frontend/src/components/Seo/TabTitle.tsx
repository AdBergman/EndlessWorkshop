import { useLayoutEffect } from "react";
import { setOpenedTitle } from "./openedTitle";

/** What the tab says as long as one thing is open in a table. Five tabs called "Units" cannot be told apart. */
export function TabTitle({ title }: { title: string }) {
  useLayoutEffect(() => {
    setOpenedTitle(title);
    return () => setOpenedTitle(undefined);
  }, [title]);
  return null;
}
