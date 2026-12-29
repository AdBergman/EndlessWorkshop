import type { AddressChanges } from "@/app/useAddress";
import type { Hero } from "@/game/heroTypes";
import styles from "./TreeChoice.module.css";
import { factionOptions, heroesOf } from "./skillList";
import { plural } from "./words";

interface TreeChoiceProps {
  heroes: Hero[];
  /** One is there already, and the title says whose it is. */
  isTree: boolean;
  onChoose: (changes: AddressChanges) => void;
}

/** The way to every tree in one step: each is that of a class of a faction. */
export function TreeChoice({ heroes, isTree, onChoose }: TreeChoiceProps) {
  const factions = factionOptions(heroes);
  const treesOf = ({ value, name }: (typeof factions)[number]) =>
    [...new Set(heroesOf(heroes, value, "").map((hero) => hero.heroClass))].sort().map((one) => (
      <option key={`${value} ${one}`} value={`${value} ${one}`}>
        {name === "No faction" ? `${plural(one)} of no faction` : `${name} ${plural(one)}`}
      </option>
    ));
  const [major, others] = [true, false].map((isMajor) => factions.filter(({ group }) => (group === "Major factions") === isMajor));
  return (
    <select
      aria-label="Skill tree"
      className={styles.trees}
      value=""
      onChange={({ target }) => {
        const [faction, heroClass] = target.value.split(" ");
        onChoose(heroClass ? { faction, class: heroClass } : { faction: null, class: null });
      }}
    >
      <option value="" disabled>
        {isTree ? "Another tree" : "Choose a tree"}
      </option>
      {isTree && <option value="all">Every skill</option>}
      {major.map((one) => (
        <optgroup key={one.value} label={one.name}>
          {treesOf(one)}
        </optgroup>
      ))}
      <optgroup label="Others">{others.map(treesOf)}</optgroup>
    </select>
  );
}
