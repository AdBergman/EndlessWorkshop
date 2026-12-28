import type { FactionTrait } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { EffectLine } from "@/game/types";
import styles from "./rows.module.css";

export function Traits({ traits }: { traits: FactionTrait[] }) {
  return (
    <dl className={styles.rows}>
      {traits.map(({ ref, text, effects, statuses }) => (
        <div key={ref.key}>
          <dt>{ref.name}</dt>
          <dd>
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
          </dd>
        </div>
      ))}
    </dl>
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
