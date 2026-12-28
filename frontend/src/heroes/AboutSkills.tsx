import { Link } from "react-router-dom";
import { changed } from "@/app/useAddress";
import type { Hero, HeroClass, HeroesAnswer } from "@/game/heroTypes";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./AboutSkills.module.css";
import { HowSkillsWork } from "./HowSkillsWork";
import { placeOfLevel } from "./skillList";

interface AboutSkillsProps extends Pick<HeroesAnswer, "attributes"> {
  heroClass?: HeroClass;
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

/** Above a tree: the ways to its levels, whose it is, and what holds for all its skills. */
export function AboutSkills({ heroClass, learners, hero, levels, attributes }: AboutSkillsProps) {
  const onPhone = useMedia(phone);
  const whose = (
    <>
      What{" "}
      {learners.map((one, index) => (
        <span key={one.ref.key}>
          {index > 0 && (index === learners.length - 1 ? " and " : ", ")}
          <HeroLink hero={one} />
        </span>
      ))}{" "}
      can learn
    </>
  );
  const ofHero = hero && (
    <>
      <HeroLink hero={hero} />, level 1: {attributes.map(({ number, ref }) => `${ref.name} ${hero.withGear[number]}`).join(" · ")}
    </>
  );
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
      <HowItWorks sentence={ofHero ?? whose} title="How skills work">
        {hero && (
          <Part title="Whose they are">
            <p>{whose}.</p>
          </Part>
        )}
        <HowSkillsWork heroClass={heroClass} />
      </HowItWorks>
    </>
  );
}

const HeroLink = ({ hero: { ref, faction } }: { hero: Hero }) => (
  <Link to={changed("/heroes", { faction: faction?.key, open: ref.key })}>{ref.name}</Link>
);
