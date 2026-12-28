import { AbilityName } from "@/game/AbilityName";
import type { HeroAttribute } from "@/game/heroTypes";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { Ability, Active } from "@/game/types";
import type { KnownItem } from "./itemList";
import type { Bonus } from "./itemWords";
import styles from "./WhatItDoes.module.css";

interface WhatItDoesProps {
  item: KnownItem;
  /** What it adds, where no column says it. */
  numbers: Bonus[];
  /** What the heading above the row says already. */
  without?: Ability[];
  attributes: HeroAttribute[];
  foundIn: FoundIn[];
}

/** In a row: what always works with its words, and what somebody has to use only by its name. All of a consumable is there to be used. */
export function WhatItDoes({ item, numbers, without = [], attributes, foundIn }: WhatItDoesProps) {
  return (
    <div className={styles.does}>
      {numbers.length > 0 && (
        <p className={styles.numbers}>
          {numbers.map(({ number, amount, name }) => (
            <span key={number}>
              <b>{amount}</b> {name}
            </span>
          ))}
        </p>
      )}
      {item.does
        .filter((ability) => !without.includes(ability))
        .map((ability) => {
          const { ref, effects, never, active } = ability;
          const isShort = active && item.type !== "consumable";
          // What the search has found stands in the row, and says itself what its amounts grow with.
          const lines = isShort ? (foundIn.find((one) => one.ref.key === ref.key)?.lines ?? []) : effects;
          return (
            <div key={ref.key}>
              {isShort && <span className={styles.active}>Active </span>}
              {isShort ? (
                <AbilityName ability={ref} effects={effects} never={never}>
                  <strong>{ref.name}</strong>
                </AbilityName>
              ) : (
                <strong>{ref.name}</strong>
              )}
              {isShort && lines.length === 0 && <GrowsWith active={active} attributes={attributes} />}{" "}
              <LinesInRow effects={lines} never={isShort ? undefined : never} />
            </div>
          );
        })}
    </div>
  );
}

/** Which attributes of the hero raise its amounts. */
export function GrowsWith({ active: { growsWith }, attributes }: { active: Active; attributes: HeroAttribute[] }) {
  if (growsWith?.length === 0) return null;
  const names = attributes.filter(({ number }) => growsWith?.includes(number)).map(({ ref }) => ref.name);
  return <span className="muted"> {growsWith ? `grows with ${names.join(", ")}` : "what it grows with is not known"}</span>;
}
