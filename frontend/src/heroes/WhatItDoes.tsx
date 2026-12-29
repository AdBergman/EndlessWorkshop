import { AbilityName } from "@/game/AbilityName";
import type { HeroAttribute } from "@/game/heroTypes";
import { linkedOnce } from "@/game/linkedOnce";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { Ability, Active } from "@/game/types";
import { allOf } from "@/game/words";
import { Icon } from "@/parts/Icon";
import { itemAbilityIcon } from "./heroIcons";
import type { KnownItem } from "./itemList";
import { isShortInRow, type Bonus } from "./itemWords";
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

/** In a row: what always works with its words, and what somebody has to use only by its name. */
export function WhatItDoes({ item, numbers, without = [], attributes, foundIn }: WhatItDoesProps) {
  const linked = new Set<string>();
  return (
    <>
      {numbers.length > 0 && <div>{numbers.map(({ amount, name }) => `${amount} ${name}`).join(", ")}</div>}
      {item.does
        .filter((ability) => !without.includes(ability))
        .map((ability) => {
          const { ref, effects, never, active } = ability;
          const isShort = isShortInRow(ability, item);
          // What the search has found stands in the row, and says itself what its amounts grow with.
          const lines = linkedOnce(isShort ? (foundIn.find((one) => one.ref.key === ref.key)?.lines ?? []) : effects, linked);
          const icon = itemAbilityIcon(ref.key);
          return (
            <div key={ref.key} className={styles.does}>
              {icon && <Icon src={icon} />}
              <div>
                {isShort ? (
                  <AbilityName ability={ref} effects={effects} never={never}>
                    <strong>{ref.name}</strong>
                  </AbilityName>
                ) : (
                  <strong>{ref.name}</strong>
                )}
                {isShort && lines.length === 0 && <small>{["Active", active && growsInWords(active, attributes)].filter(Boolean).join(", ")}</small>}
                <LinesInRow effects={lines} never={isShort ? undefined : never} />
              </div>
            </div>
          );
        })}
    </>
  );
}

/** Which attributes of the hero raise its amounts: "grows with Might and Intuition". */
export function growsInWords({ growsWith }: Active, attributes: HeroAttribute[]): string | undefined {
  if (!growsWith) return "what it grows with is not known";
  if (growsWith.length === 0) return undefined;
  return `grows with ${allOf(attributes.filter(({ number }) => growsWith.includes(number)).map(({ ref }) => ref.name))}`;
}
