import { useEffect, useState } from "react";

/**
 * A part of a page that the page can begin without, such as what an open row says. It is loaded as soon as the rest stands, so most
 * readers never wait for it. When it cannot be loaded, the Answer around the page says so.
 * @param load always the same function, that imports it
 */
export function useLater<Part>(load: () => Promise<Part>, isTime: boolean): Part | undefined {
  const [part, setPart] = useState<Part>();
  useEffect(() => {
    if (!isTime) return;
    load().then(
      (loaded) => setPart(() => loaded),
      (error) =>
        setPart(() => {
          throw error;
        }),
    );
  }, [load, isTime]);
  return part;
}
