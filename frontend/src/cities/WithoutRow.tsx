import { use } from "react";
import { Answer } from "@/game/Answer";
import { GameText } from "@/game/GameText";
import { load } from "@/game/load";
import type { Preview } from "@/game/types";
import styles from "./CityInspector.module.css";

/** A link can name something that no list has: a resource without a market, or what the game has dropped. */
export function WithoutRow({ thing }: { thing: string }) {
  return (
    <Answer of="entry" failed={<p>This is not in the current game data.</p>}>
      <Known thing={thing} />
    </Answer>
  );
}

function Known({ thing }: { thing: string }) {
  const { ref, text } = use(load<Preview>(`/things/${encodeURIComponent(thing)}/preview`));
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
