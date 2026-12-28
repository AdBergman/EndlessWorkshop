import { EffectLines } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import type { Kind, Preview } from "@/game/types";
import styles from "./HeroInspector.module.css";

/** Why no list has it. A list has what a player can get by the game's data, and what the heroes in it can learn. */
const reasons: Partial<Record<Kind, string>> = {
  hero: "The game's data does not say how to get this Hero, so the list does not have it.",
  equipment: "The game's data does not say how to get this item, so the list does not have it.",
  heroSkill: "No Hero in the list can learn it.",
  heroSkillTree: "No Hero in the list has it.",
};

/** What a link can still say about a hero, an item or a skill that no list has. */
export function NotListed({ ref: { kind }, faction, effects, never }: Preview) {
  return (
    <>
      {faction && (
        <p>
          <ThingLink thing={faction} />
        </p>
      )}
      <EffectLines effects={effects} never={never} />
      {reasons[kind] && <p className={styles.text}>{reasons[kind]}</p>}
    </>
  );
}
