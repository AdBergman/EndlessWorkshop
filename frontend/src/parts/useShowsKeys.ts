import { useKept } from "./useKept";

const name = "showKeys";
const isTrue = (kept: unknown) => kept === true;

/** Whether tables show the game's own key of every row: one switch for all of them, also on the next visit. */
export function useShowsKeys(): [boolean, () => void] {
  const [shows, change] = useKept(name, isTrue);
  const toggle = () => {
    change((before) => !before);
    // The switch and the table are apart, and a browser tells only its other tabs.
    window.dispatchEvent(new StorageEvent("storage", { key: name }));
  };
  return [shows, toggle];
}
