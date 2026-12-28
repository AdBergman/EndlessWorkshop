import { use, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { GameText } from "@/game/GameText";
import { load } from "@/game/load";
import type { Preview } from "@/game/types";
import { SearchBox } from "@/parts/Toolbar";
import styles from "./CityInspector.module.css";

/** A link can name something that no list has: a higher level, a resource without a market, or what the game has dropped. */
export function WithoutRow({ thing }: { thing: string }) {
  return (
    <Answer of="entry" failed={(_, { status }) => (status === 404 ? <Gone /> : undefined)}>
      <Known thing={thing} />
    </Answer>
  );
}

function Known({ thing }: { thing: string }) {
  const { addressWith } = useAddress();
  const { ref, page, text } = use(load<Preview>(`/things/${encodeURIComponent(thing)}/preview`));
  if (page) return <Navigate to={addressWith({ open: page.key })} replace />;
  return (
    <>
      <div className={styles.heading}>
        <h2>{ref.name}</h2>
      </div>
      {text && (
        <p className={styles.line}>
          <GameText text={text} />
        </p>
      )}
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
