import { use, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { addressOf, contentsAddress } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { Answer } from "./Answer";
import { GameText } from "./GameText";
import { load, useExtra } from "./load";
import type { Preview, SearchAnswer } from "./types";
import styles from "./WithoutRow.module.css";

interface WithoutRowProps {
  /** The key in the address. */
  thing: string;
  /** What the page can say of it beside its name. */
  more?: (preview: Preview) => ReactNode;
}

/** A link can name something that no list of the page has: a higher level, what nobody can get, or what the game has dropped. */
export function WithoutRow({ thing, more }: WithoutRowProps) {
  return (
    <Answer of="entry" failed={(_, { status }) => (status === 404 ? <Gone thing={thing} /> : undefined)}>
      <Known thing={thing} more={more} />
    </Answer>
  );
}

function Known({ thing, more }: WithoutRowProps) {
  const { params, addressWith } = useAddress();
  const { pathname } = useLocation();
  const preview = use(load<Preview>(`/things/${encodeURIComponent(thing)}/preview`));
  const { ref, page, text } = preview;

  const [path, search] = addressOf(page ?? ref).split("?");
  const wanted = Object.fromEntries(new URLSearchParams(search));
  // It opens on another page, or on this one by another key or in another list. The filters of this page stay.
  if (path !== pathname) return <Navigate to={`${path}?${search ?? ""}`} replace />;
  if (Object.entries(wanted).some(([name, value]) => params.get(name) !== value)) return <Navigate to={addressWith(wanted)} replace />;
  return (
    <>
      <h2 className={styles.name}>{ref.name}</h2>
      {text && (
        <p className={styles.line}>
          <GameText text={text} />
        </p>
      )}
      {more?.(preview)}
    </>
  );
}

function Gone({ thing }: { thing: string }) {
  const words = wordsOf(thing);
  const found = useExtra<SearchAnswer>(`/search?${new URLSearchParams({ q: words })}`);
  return (
    <>
      <p className={styles.line}>Entry not found. Check the address, or search.</p>
      {found && found.all > 0 && (
        <p className={styles.line}>
          <Link to={contentsAddress({ q: words })}>Search for “{words}”</Link>
        </p>
      )}
    </>
  );
}

/** "Unit_KinOfSheredyn_Archer" is about "Kin Of Sheredyn Archer": the first word of a key says what kind of thing it is, and its numbers nothing. */
const wordsOf = (key: string) =>
  key
    .replace(/^[^_]*_(?=.)/, "")
    .replace(/([a-z])(?=[A-Z])/g, "$1 ")
    .replace(/[\W_\d]+/g, " ")
    .trim();
