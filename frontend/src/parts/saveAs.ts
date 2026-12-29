import { load } from "@/game/load";
import type { InfoAnswer } from "@/game/types";

/** Saves a table as a file. Its name says of which version of the game it is; when that cannot be had, it is saved without. */
export async function saveAs(name: string, table: string) {
  const version = await load<InfoAnswer>("/info").then(
    ({ gameVersion }) => `-game-${gameVersion}`,
    () => "",
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([table], { type: "text/csv;charset=utf-8" }));
  link.download = `${name}${version}.csv`;
  link.click();
  // Not at once: the browser is still reading it.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
