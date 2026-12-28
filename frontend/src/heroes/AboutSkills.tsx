import { Link } from "react-router-dom";
import { changed } from "@/app/useAddress";
import { GameText } from "@/game/GameText";
import type { Hero, HeroesAnswer } from "@/game/heroTypes";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./AboutSkills.module.css";
import { placeOfLevel } from "./skillList";

interface AboutSkillsProps extends Pick<HeroesAnswer, "attributes" | "classes"> {
  /** Who learns the skills of the tree. */
  learners: Hero[];
  /** The hero from which a reader has come. */
  hero?: Hero;
  levels: number[];
}

function goTo(place: string) {
  const level = document.getElementById(place);
  level?.scrollIntoView();
  level?.focus({ preventScroll: true });
}

/** Above a tree: whose it is, and what holds for all its skills. */
export function AboutSkills({ learners, hero, levels, attributes, classes }: AboutSkillsProps) {
  const onPhone = useMedia(phone);
  const text = classes.find(({ name }) => name === learners[0]?.heroClass)?.text;
  return (
    <>
      {onPhone && (
        <nav aria-label="Levels" className={styles.levels}>
          {levels.map((level) => (
            <button key={level} onClick={() => goTo(placeOfLevel(level))}>
              {level === 0 ? "From the start" : `Level ${level}`}
            </button>
          ))}
        </nav>
      )}
      <div className={styles.about}>
        <p>
          What{" "}
          {learners.map((one, index) => (
            <span key={one.ref.key}>
              {index > 0 && (index === learners.length - 1 ? " and " : ", ")}
              <Link to={changed("/heroes", { faction: one.faction?.key, open: one.ref.key })}>{one.ref.name}</Link>
            </span>
          ))}{" "}
          can learn.
        </p>
        {hero && (
          <p>
            <strong>{hero.ref.name}</strong>, level 1:{" "}
            {attributes.map(({ number, ref }) => `${ref.name} ${hero.withGear[number]}`).join(" · ")}
          </p>
        )}
        <p>Each level gives one Hero Point: for one skill, or to raise an attribute.</p>
        {text && (
          <p>
            The game says: <GameText text={text} />
          </p>
        )}
      </div>
    </>
  );
}
