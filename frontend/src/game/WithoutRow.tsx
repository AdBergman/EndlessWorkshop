import { use, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { SearchBox } from "@/parts/Toolbar";
import { Answer } from "./Answer";
import { GameText } from "./GameText";
import { load } from "./load";
import type { Preview } from "./types";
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
    <Answer of="entry" failed={(_, { status }) => (status === 404 ? <Gone /> : undefined)}>
      <Known thing={thing} more={more} />
    </Answer>
  );
}

function Known({ thing, more }: WithoutRowProps) {
  const { params, addressWith } = useAddress();
  const { pathname } = useLocation();
  const preview = use(load<Preview>(`/things/${encodeURIComponent(thing)}/preview`));
  const { ref, page, text } = preview;

  const [path, search] = (addressOf(page ?? ref) ?? "").split("?");
  const wanted = Object.fromEntries(new URLSearchParams(search));
  // It opens on another page, or on this one by another key or in another list. The filters of this page stay.
  if (path && path !== pathname) return <Navigate to={`${path}?${search ?? ""}`} replace />;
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

function Gone() {
  const { adjust } = useAddress();
  const [name, setName] = useState("");
  return (
    <form
      className={styles.gone}
      onSubmit={(event) => {
        event.preventDefault();
        adjust({ open: null, q: name });
      }}
    >
      <p>This old address leads to nothing today. Search for the name.</p>
      <SearchBox label="Name" placeholder="Name" value={name} onChange={setName} autoFocus />
      <button>Search</button>
    </form>
  );
}
