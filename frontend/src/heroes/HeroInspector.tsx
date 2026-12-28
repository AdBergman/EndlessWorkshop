import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AbilityName } from "@/game/AbilityName";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines, GameText } from "@/game/GameText";
import type { HeroesAnswer, HeroNumbers } from "@/game/heroTypes";
import { HowToGetIt } from "@/game/HowToGetIt";
import { heroClassIcon } from "@/game/icons";
import { Lore } from "@/game/Lore";
import { ThingLink } from "@/game/ThingLink";
import type { Source } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { isForEachOne, isOnHaven, type KnownHero } from "./heroList";
import styles from "./HeroInspector.module.css";
import { levelsOf, skillsAddress, skillsOf } from "./skillList";
import { levelInWords, withoutRepeats } from "./words";

interface HeroInspectorProps {
  hero: KnownHero;
  heroes: KnownHero[];
  answer: HeroesAnswer;
  /** The table does not show it. */
  outsideFilters: boolean;
}

export function HeroInspector({ hero, heroes, answer, outsideFilters }: HeroInspectorProps) {
  const { councilor } = hero;
  const text = answer.classes.find(({ name }) => name === hero.heroClass)?.text;
  const abilities = hero.abilities.flatMap(({ key }) => answer.abilities.find(({ ref }) => ref.key === key) ?? []);
  const own = abilities.filter(({ ofClass }) => !ofClass);
  const ofClass = withoutRepeats(abilities.filter((ability) => ability.ofClass).flatMap(({ effects }) => effects));
  return (
    <WithStatusWords lines={[...own.flatMap(({ effects }) => effects), ...ofClass]}>
      <Heading hero={hero} />
      {outsideFilters && <small>Outside the current filters</small>}
      <Numbers hero={hero} heroes={heroes} attributes={answer.attributes} />
      {text && (
        <p className={styles.text}>
          The game says: <GameText text={text} />
        </p>
      )}
      {councilor && (
        <InspectorSection title="In the Council">
          <InspectorList>
            <li>
              <strong>{councilor.ref.name}</strong> <span className="muted">{councilor.seat}</span>
              <EffectLines effects={councilor.effects} />
            </li>
          </InspectorList>
          {isForEachOne(councilor) && <small className={styles.note}>On Districts, Cities or Units: for each one.</small>}
        </InspectorSection>
      )}
      <Traits hero={hero} {...answer} />
      <Skills hero={hero} {...answer} />
      {/* Without the faction of the hero: a quest of its faction is not for the others, and that has to be said. */}
      <HowToGetIt thing={{ sources: hero.sources }} more={(source) => <MoreOfWay way={source.way} hero={hero} {...answer} />} />
      {own.length > 0 && (
        <InspectorSection title="Abilities">
          <InspectorList>
            {own.map(({ ref, effects, never }) => (
              <li key={ref.key}>
                <strong>{ref.name}</strong>
                <EffectLines effects={effects} never={never} />
              </li>
            ))}
          </InspectorList>
        </InspectorSection>
      )}
      {ofClass.length > 0 && (
        <InspectorSection title={`Every ${hero.unitClass.name} unit`}>
          <EffectLines effects={ofClass} />
        </InspectorSection>
      )}
      <Lore text={hero.lore} />
    </WithStatusWords>
  );
}

function Heading({ hero: { ref, faction, heroClass, unitClass } }: { hero: KnownHero }) {
  const icon = heroClassIcon(heroClass);
  return (
    <div className={styles.heading}>
      {icon && <img src={icon} alt="" />}
      <div>
        <h2>{ref.name}</h2>
        <small>
          {faction ? (
            <>
              <FactionDot faction={faction} />
              <ThingLink thing={faction} />
            </>
          ) : (
            "Of no faction"
          )}{" "}
          · {heroClass} · {unitClass.name}
        </small>
      </div>
    </div>
  );
}

const range = (from: number, to: number) => `${from}–${to}`;
const percent = (chance: number) => `${Number((chance * 100).toFixed(1))}%`;

function Numbers({ hero, heroes, attributes }: Pick<HeroInspectorProps, "hero" | "heroes"> & Pick<HeroesAnswer, "attributes">) {
  const { start, withGear, perLevel, gear } = hero;
  const number = (title: string, of: (numbers: HeroNumbers) => ReactNode, aLevel = 0) => (
    <div key={title}>
      <dt>{title}</dt>
      <dd>
        {of(withGear)}
        {aLevel > 0 && <small>+{aLevel} a level</small>}
        {of(start) !== of(withGear) && <small>{of(start)} without gear</small>}
      </dd>
    </div>
  );
  const damage = ({ damageMin, damageMax }: HeroNumbers) => range(damageMin, damageMax);
  const others = heroes.filter((other) => other !== hero).map((other) => other.start);
  const lowest = Math.min(...others.map(({ damageMin }) => damageMin));
  return (
    <>
      <dl className={styles.numbers}>
        {number("Health", ({ health }) => health, perLevel.health)}
        {number("Damage", damage, perLevel.damage)}
        {number("Defense", ({ defense }) => defense)}
        {number("Critical", ({ criticalChance }) => percent(criticalChance))}
        <div>
          <dt>Range</dt>
          <dd>{hero.range}</dd>
        </div>
        {number("Move", ({ movement }) => movement)}
      </dl>
      <dl className={`${styles.numbers} ${styles.attributes}`}>
        {attributes.map((attribute) => number(attribute.ref.name, (numbers) => numbers[attribute.number]))}
      </dl>
      <p className={styles.gear}>
        Level 1, {gear.length === 0 && "wearing nothing"}
        {gear.map((item, index) => (
          <span key={item.key}>
            {index === 0 ? "wearing " : ", "}
            <ThingLink thing={item} />
          </span>
        ))}
      </p>
      {start.damageMax < lowest && (
        <small className={styles.note}>
          Without gear the Damage is {damage(start)} in the game's data, every other Hero's{" "}
          {range(lowest, Math.max(...others.map(({ damageMax }) => damageMax)))}. Not yet seen in play.
        </small>
      )}
    </>
  );
}

function Traits({ hero, traits, rules }: { hero: KnownHero } & Pick<HeroesAnswer, "traits" | "rules">) {
  const own = hero.traits.flatMap(({ key }) => traits.find(({ ref }) => ref.key === key) ?? []);
  if (own.length === 0) return null;
  const counted = own.filter((trait) => trait.counted);
  return (
    <InspectorSection title="Traits">
      <InspectorList>
        {own.map(({ ref, effects }) => (
          <li key={ref.key}>
            <strong>{ref.name}</strong>
            <EffectLines effects={effects} />
          </li>
        ))}
      </InspectorList>
      {counted.length > 0 && (
        <small className={styles.note}>
          Attributes, Health and Damage above already count{" "}
          {counted.length === own.length ? "them" : counted.map(({ ref }) => ref.name).join(" and ")}.
        </small>
      )}
      {own.some(isOnHaven) && rules.havenLevel !== null && (
        <small className={styles.note}>A Hero needs level {rules.havenLevel} to build a Haven.</small>
      )}
    </InspectorSection>
  );
}

/** By name. What they do shows on pointing at them, and for all of them at once on their own page. */
function Skills({ hero, trees, skills }: { hero: KnownHero } & Pick<HeroesAnswer, "trees" | "skills">) {
  const own = skillsOf([hero], { trees, skills });
  if (own.length === 0) return null;
  return (
    <InspectorSection title="Skills">
      {levelsOf(own).map((level) => (
        <p key={level} className={styles.skills}>
          <span className="muted">{levelInWords(level)}</span>
          {own
            .filter((skill) => skill.level === level)
            .map(({ ref, effects, never }, index) => (
              <span key={ref.key}>
                {index > 0 && <span className="muted"> · </span>}
                <AbilityName ability={ref} effects={effects} never={never}>
                  <Link to={skillsAddress(hero, ref.key)}>{ref.name}</Link>
                </AbilityName>
              </span>
            ))}
        </p>
      ))}
      {/* On a phone the page may be scrolled down to this hero. The skills begin at their top, but only after the step: before it, the
          browser would keep the top as the place to go back to. */}
      <Link className={styles.allSkills} to={skillsAddress(hero)} onClick={() => setTimeout(() => window.scrollTo(0, 0))}>
        What these {own.length} skills do
      </Link>
    </InspectorSection>
  );
}

/** A price never stands without the Upkeep, and a Hero Draft not without the condition: a link shows this without the table. */
function MoreOfWay({ way, hero, hirePrices, rules }: { way: Source["way"]; hero: KnownHero } & Pick<HeroesAnswer, "hirePrices" | "rules">) {
  if (way === "draw") {
    return (
      <span className="muted">
        {" · "}
        {hero.drawnWithPopulation ? `for the ${hero.faction?.name}, and where their Population lives` : "for every faction"}
      </span>
    );
  }
  if (way !== "market") return null;
  const price = hirePrices?.at(0)?.at(0);
  const { upkeep } = rules.mercenaries;
  return (
    <span className="muted">
      {" · "}
      {price === undefined ? "price not known" : `${price.toLocaleString("en")} Dust at level 1 if you have hired none`}, and{" "}
      {upkeep ? `${upkeep.first} Dust more Upkeep each turn` : "a higher Upkeep that is not known"}
    </span>
  );
}
