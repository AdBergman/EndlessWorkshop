import { AbilityName } from "@/game/AbilityName";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { Ability } from "@/game/types";
import { Icon } from "@/parts/Icon";
import { itemAbilityIcon } from "./heroIcons";
import styles from "./ItemAbilities.module.css";
import type { KnownItem } from "./itemList";
import type { Bonus } from "./itemWords";

interface ItemAbilitiesProps {
  item: KnownItem;
  /** What it adds, where no column says it. */
  numbers: Bonus[];
  /** What the heading above the row says already. */
  without?: Ability[];
  foundIn: FoundIn[];
}

/** In a row the abilities have only their names, as those of a unit: a row is for comparing. What a search has found in one stands under it. */
export function ItemAbilities({ item, numbers, without = [], foundIn }: ItemAbilitiesProps) {
  return (
    <>
      {numbers.length > 0 && <div>{numbers.map(({ amount, name }) => `${amount} ${name}`).join(", ")}</div>}
      <ul className={styles.abilities}>
        {item.does
          .filter((ability) => !without.includes(ability))
          .map(({ ref, effects, never }) => {
            const icon = itemAbilityIcon(ref.key);
            const found = foundIn.find((one) => one.ref.key === ref.key)?.lines ?? [];
            return (
              <li key={ref.key}>
                <AbilityName ability={ref} effects={effects} never={never}>
                  {icon && <Icon src={icon} />}
                  <span>{ref.name}</span>
                </AbilityName>
                {found.length > 0 && <LinesInRow effects={found} />}
              </li>
            );
          })}
      </ul>
    </>
  );
}
