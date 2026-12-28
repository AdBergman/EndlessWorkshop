import type { FactionTrait } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { EffectLine } from "@/game/types";
import styles from "./rows.module.css";

export function Traits({ traits }: { traits: FactionTrait[] }) {
  return (
    <dl className={styles.rows}>
      {traits.map((trait) => (
        <div key={trait.ref.key}>
          <dt>{trait.ref.name}</dt>
          <dd>
            <WhatItDoes trait={trait} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** What the game says about a trait, its lines, and the statuses that they name. */
export function WhatItDoes({ trait: { text, effects, statuses } }: { trait: FactionTrait }) {
  return (
    <>
      {text && (
        <p>
          <GameText text={text} />
        </p>
      )}
      <AllEffects effects={effects} />
      {!text && effects.length === 0 && <NotKnown />}
      {statuses.map((status) => (
        <div key={status.ref.key} className={styles.status}>
          <strong>{status.ref.name}</strong>
          <EffectLines effects={status.effects} />
        </div>
      ))}
    </>
  );
}

/** What the game shows, and then what it does without showing it. */
export function AllEffects({ effects }: { effects: EffectLine[] }) {
  const hidden = effects.filter((line) => line.notInTooltip);
  return (
    <>
      <EffectLines effects={effects.filter((line) => !line.notInTooltip)} />
      {hidden.length > 0 && (
        <>
          <small className={styles.hidden}>The game does not show this:</small>
          <EffectLines effects={hidden} />
        </>
      )}
    </>
  );
}
