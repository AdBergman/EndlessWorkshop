import { AbilityName } from "@/game/AbilityName";
import { abilityIcon } from "@/game/abilityIcons";
import type { Ability } from "@/game/types";
import { Icon } from "@/parts/Icon";
import styles from "./AbilitySigns.module.css";

/** The abilities of a row, each with its picture. Where the table is short of room, the names are only heard and seen on pointing at a picture. */
export function AbilitySigns({ abilities }: { abilities: Ability[] }) {
  return (
    <ul className={styles.signs}>
      {abilities.map(({ ref, effects, never }) => {
        const icon = abilityIcon(ref.key);
        return (
          <li key={ref.key}>
            <AbilityName ability={ref} effects={effects} never={never}>
              {icon && <Icon src={icon} />}
              <span className={icon && styles.name}>{ref.name}</span>
            </AbilityName>
          </li>
        );
      })}
    </ul>
  );
}
