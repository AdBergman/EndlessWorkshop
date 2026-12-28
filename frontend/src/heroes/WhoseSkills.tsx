import { Link } from "react-router-dom";
import { changed } from "@/app/useAddress";
import type { Hero, HeroAttribute } from "@/game/heroTypes";
import { listed } from "@/game/listed";
import styles from "./WhoseSkills.module.css";

interface WhoseSkillsProps {
  /** Who learns the skills of the tree. */
  learners: Hero[];
  /** The one from which a reader has come. */
  hero?: Hero;
  attributes: HeroAttribute[];
}

/** Over a tree: whose it is. The amounts of its skills grow with the attributes of the hero. */
export function WhoseSkills({ learners, hero, attributes }: WhoseSkillsProps) {
  const others = learners.filter((one) => one !== hero);
  return (
    <p className={styles.whose}>
      {hero && (
        <span>
          <HeroLink hero={hero} /> at level 1: {attributes.map(({ number, ref }) => `${ref.name} ${hero.withGear[number]}`).join(", ")}
        </span>
      )}
      {others.length > 0 && (
        <span>
          {hero ? "The same tree: " : "The tree of "}
          {listed(others.map((one) => <HeroLink hero={one} />))}
        </span>
      )}
    </p>
  );
}

const HeroLink = ({ hero: { ref, faction } }: { hero: Hero }) => (
  <Link to={changed("/heroes", { faction: faction?.key, open: ref.key })}>{ref.name}</Link>
);
