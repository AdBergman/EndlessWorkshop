import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import { useExtra } from "./load";
import type { SearchAnswer } from "./types";
import styles from "./EntryNotFound.module.css";

interface EntryNotFoundProps {
  /** The key in the address. */
  thing: string;
  /** It is all that the page has to say, and not only an open row. */
  isPage?: true;
}

/** For an address with a key that the game does not have, or not any more. */
export function EntryNotFound({ thing, isPage }: EntryNotFoundProps) {
  const words = wordsOf(thing);
  const found = useExtra<SearchAnswer>(`/search?${new URLSearchParams({ q: words })}`);
  return (
    <div className={styles.missing}>
      {isPage && <h1>Entry not found</h1>}
      <p role={isPage && "alert"}>{!isPage && "Entry not found. "}Check the address, or search.</p>
      {found && found.all > 0 && <Link to={contentsAddress({ q: words })}>Search for “{words}”</Link>}
    </div>
  );
}

/** "Unit_KinOfSheredyn_Archer" is about "Kin Of Sheredyn Archer": the first word of a key says what kind of thing it is, and its numbers nothing. */
const wordsOf = (key: string) =>
  key
    .replace(/^[^_]*_(?=.)/, "")
    .replace(/([a-z])(?=[A-Z])/g, "$1 ")
    .replace(/[\W_\d]+/g, " ")
    .trim();
