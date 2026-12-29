import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { abilityIcon } from "@/game/abilityIcons";
import { AbilityName } from "@/game/AbilityName";
import { goodAgainst, weakAgainst, withoutBonuses } from "@/game/against";
import { Classes } from "@/game/Classes";
import { Emblem } from "@/game/Emblem";
import { EffectLines, GameText } from "@/game/GameText";
import type { HeroesAnswer } from "@/game/heroTypes";
import { FirstWays } from "@/game/HowToGetIt";
import { heroClassIcon, unitClassIcon } from "@/game/icons";
import { useExtra } from "@/game/load";
import { ThingLink } from "@/game/ThingLink";
import type { Source } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { WithStatusWords } from "@/game/WithStatusWords";
import { Icon } from "@/parts/Icon";
import { Drawing, Facts, ForModders, NameAlone } from "@/parts/Opened";
import { RowSays, StandsAlone } from "@/parts/standsAlone";
import styles from "./HeroDetails.module.css";
import { markOf, skillIcon } from "./heroIcons";
import { isOnHaven, type KnownHero } from "./heroList";
import { HeroNumbers } from "./HeroNumbers";
import { Signed, SignedList } from "./Signed";
import { levelsOf, skillsAddress, skillsOf } from "./skillList";
import { fitsInRow, levelInWords, withoutRepeats } from "./words";

interface HeroDetailsProps {
  hero: KnownHero;
  heroes: KnownHero[];
  answer: HeroesAnswer;
  /** The table does not show it. */
  outsideFilters: boolean;
}

/** What a hero is, under the row: the numbers, what it brings and learns, and how it comes. */
export function HeroDetails({ hero, heroes, answer, outsideFilters }: HeroDetailsProps) {
  const { ref, lore } = hero;
  // The row has the icon of the class already.
  const portrait = markOf(ref.key) ?? (use(StandsAlone) ? heroClassIcon(hero.heroClass) : undefined);
  const abilities = hero.abilities.flatMap(({ key }) => answer.abilities.find((one) => one.ref.key === key) ?? []);
  return (
    <WithStatusWords lines={abilities.flatMap(({ effects }) => effects)}>
      <NameAlone name={ref.name} isOutside={outsideFilters} />
      <div className={styles.look}>
        {portrait && <Drawing src={portrait} />}
        <HeroNumbers hero={hero} heroes={heroes} attributes={answer.attributes} traits={answer.traits} />
        {lore && (
          <p className={styles.lore}>
            <GameText text={lore} />
          </p>
        )}
      </div>
      <div>
        <Brings hero={hero} abilities={abilities} traits={answer.traits} rules={answer.rules} />
        <Skills hero={hero} {...answer} />
      </div>
      <div>
        <HeroFacts hero={hero} {...answer} />
        <ForModders thing={answer.heroes.find((one) => one.ref.key === ref.key) ?? hero} />
      </div>
    </WithStatusWords>
  );
}

/** To the Council, to a Haven and to the army. */
function Brings({ hero, abilities, traits, rules }: { hero: KnownHero } & Pick<HeroesAnswer, "abilities" | "traits" | "rules">) {
  const { councilor, unitClass } = hero;
  const isInRow = useIsCouncilInRow(hero);
  const own = abilities.filter(({ ofClass }) => !ofClass);
  const ofClass = withoutBonuses(withoutRepeats(abilities.filter((ability) => ability.ofClass).flatMap(({ effects }) => effects)));
  return (
    <SignedList>
      {councilor && !isInRow && (
        <Signed icon={councilIcon} title={councilor.ref.name} note="In the Council, any seat">
          <EffectLines effects={councilor.effects} />
        </Signed>
      )}
      {hero.traits
        .flatMap(({ key }) => traits.find((one) => one.ref.key === key) ?? [])
        .map((trait) => (
          <Signed key={trait.ref.key} icon={undefined} title={trait.ref.name} note="Trait">
            <EffectLines effects={trait.effects} />
            {isOnHaven(trait) && rules.havenLevel !== null && <small>A Hero needs level {rules.havenLevel} to build a Haven.</small>}
          </Signed>
        ))}
      {own.map(({ ref, effects, never }) => (
        <Signed key={ref.key} icon={abilityIcon(ref.key)} title={ref.name} note="Ability">
          <EffectLines effects={effects} never={never} />
        </Signed>
      ))}
      {ofClass.length > 0 && (
        <Signed icon={unitClassIcon(classOfUnits(hero).key)} title={`Every ${unitClass.name} Unit`}>
          <EffectLines effects={ofClass} />
        </Signed>
      )}
    </SignedList>
  );
}

/** The row has no room for a long one. */
const useIsCouncilInRow = ({ councilor }: KnownHero) => use(RowSays).has("council") && !!councilor && fitsInRow(councilor);

const councilIcon = "/svg/common/UI_Common_Council.svg";

/** For the game a hero has a class of its own, "UnitClass_Infantry_Hero", but it fights as the units of that class do. */
const classOfUnits = ({ unitClass }: KnownHero) => ({ ...unitClass, key: unitClass.key.replace(/_Hero$/, "") });

/** By name. What they do shows on pointing at them, and for all of them at once on their own page. */
function Skills({ hero, trees, skills }: { hero: KnownHero } & Pick<HeroesAnswer, "trees" | "skills">) {
  const own = skillsOf([hero], { trees, skills });
  if (own.length === 0) return null;
  return (
    <section className={styles.skills}>
      <h3>Skills</h3>
      <div className={styles.levels}>
        {levelsOf(own).map((level) => (
          <div key={level}>
            <small>{levelInWords(level)}</small>
            <ul>
              {own
                .filter((skill) => skill.level === level)
                .map(({ ref, effects, never }) => (
                  <li key={ref.key}>
                    {skillIcon(ref.key) && <Icon src={skillIcon(ref.key)!} />}
                    <AbilityName ability={ref} effects={effects} never={never}>
                      <Link to={skillsAddress(hero, ref.key)}>{ref.name}</Link>
                    </AbilityName>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {/* The page may be scrolled down to this hero. The skills begin at their top, but only after the step: before it, the browser would
          keep the top as the place to go back to. */}
      <Link to={skillsAddress(hero)} onClick={() => setTimeout(() => window.scrollTo(0, 0))}>
        What these {own.length} skills do
      </Link>
    </section>
  );
}

function HeroFacts({ hero, hirePrices, rules }: { hero: KnownHero } & Pick<HeroesAnswer, "hirePrices" | "rules">) {
  const { addressWith } = useAddress();
  const bonuses = useExtra<UnitsAnswer>("/units")?.fight.classBonuses;
  const isAlone = use(StandsAlone);
  const isCouncilInRow = useIsCouncilInRow(hero);
  const unitClass = classOfUnits(hero);
  const againstAll = bonuses?.filter(({ against }) => against.length === 0).map(({ percent, by }) => ({ percent, classes: by }));
  const facts: [string, ReactNode][] = [
    // Else they stand in the row above.
    ["Class", isAlone && `${hero.heroClass}, ${hero.unitClass.name}`],
    ["Faction", isAlone && hero.faction && <><Emblem faction={hero.faction} /> <ThingLink thing={hero.faction} /></>],
    [
      "How to get",
      // Without the faction of the hero: a quest of its faction is not for the others, and that has to be said.
      <FirstWays
        thing={{ sources: hero.sources }}
        more={({ way }) => <MoreOfWay way={way} hero={hero} hirePrices={hirePrices} rules={rules} />}
      />,
    ],
    // The row says what it gives there, but not what the game calls it.
    ["In the Council", isCouncilInRow && <><ThingLink thing={hero.councilor!.ref} />, works in any seat</>],
    ["Wears", hero.gear.length > 0 ? hero.gear.map((item) => <div key={item.key}><ThingLink thing={item} /></div>) : "Nothing"],
    ["Good against", bonuses && <Classes of={goodAgainst(unitClass, bonuses)} says="more Damage to them" />],
    [
      "Weak against",
      bonuses && (
        <>
          {weakAgainst(unitClass, bonuses).length > 0 && <Classes of={weakAgainst(unitClass, bonuses)} says="more Damage from them" />}
          <Classes of={againstAll!} says="more Damage from them to every Hero" />
        </>
      ),
    ],
    ["In general", <Link to={addressWith({ explain: "heroes" })}>How Heroes work</Link>],
  ];
  return <Facts facts={facts} />;
}

/** A price never stands without the Upkeep, and a Hero Draft not without the condition: a link shows this without the table. */
function MoreOfWay({ way, hero, hirePrices, rules }: { way: Source["way"]; hero: KnownHero } & Pick<HeroesAnswer, "hirePrices" | "rules">) {
  if (way === "draw") {
    return (
      <div className="muted">
        {hero.drawnWithPopulation ? `For the ${hero.faction?.name}, and where their Population lives` : "For every faction"}
      </div>
    );
  }
  if (way !== "market") return null;
  const price = hirePrices?.at(0)?.at(0);
  const { upkeep } = rules.mercenaries;
  return (
    <div className="muted">
      {price === undefined ? "Price not known" : `${price.toLocaleString("en")} Dust at level 1 if you have hired none`}, and{" "}
      {upkeep ? `${upkeep.first} Dust more Upkeep each turn` : "a higher Upkeep that is not known"}
    </div>
  );
}
