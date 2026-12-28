import { Fragment } from "react";
import type { FactionsAnswer, HeroRow, MinorFactionAnswer, UnitRow } from "@/game/factionTypes";
import { forWhom, theFactions } from "@/game/forWhom";
import { EffectLines, RightLine } from "@/game/GameText";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import { bonusesStay, otherMealsInWords, workInWords } from "@/game/populationWords";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { numberInWords } from "@/game/words";
import { Opened } from "../Buildings";
import { Rows, type Row } from "../Rows";
import { AllEffects } from "../Traits";
import { Ways } from "../Ways";
import { lineInWords } from "../words";
import { CountsItsOwn } from "./CountsItsOwn";
import { Needs } from "./Needs";
import styles from "./WhatYouGet.module.css";

interface WhatYouGetProps {
  faction: MinorFactionAnswer;
  /** What it shares with the others. */
  answer: FactionsAnswer;
}

/** What a minor faction gives to the empire that it joins, losses among it. */
export function WhatYouGet({ faction, answer: { major, winningOver, sameForAll } }: WhatYouGetProps) {
  const { alliance, populations, buildings, units, elder, heroes } = faction;
  const [{ faction: mine }] = useMyGame();
  const { otherMeals, countsItsOwn } = winningOver;
  const myMeal = otherMeals.find((meal) => meal.faction.key === mine?.key);
  const isCounting = alliance.some(({ effects }) => effects.some((line) => countsItsOwn && lineInWords(line).includes(countsItsOwn)));
  const rows: Row[] = [
    {
      title: "As your Protectorate",
      content: (
        <>
          {alliance.map(({ traits, effects }, index) => (
            <Fragment key={index}>
              <strong className={styles.name}>{traits.map(({ name }) => name).join(", ")}</strong>
              <EffectLines effects={effects} />
            </Fragment>
          ))}
          {isCounting && countsItsOwn && (
            <small>
              <CountsItsOwn words={countsItsOwn} />
            </small>
          )}
        </>
      ),
    },
    ...populations.flatMap((people, index): Row[] => [
      {
        id: index === 0 ? "population" : undefined,
        title: populations.length > 1 ? `Each ${people.ref.name}` : "Each of its people",
        content: (
          <>
            {people.effects.length > 0 ? <AllEffects effects={people.effects} /> : <NotKnown />}
            <Needs people={people} other={myMeal} />
          </>
        ),
      },
      ...people.collection.map(({ at, exceptions, opens, effects }) => ({
        title: `With ${numberInWords(at)} in your empire`,
        note: exceptions.map((other) => `${other.at} for ${theFactions(other.factions)}`).join(", "),
        content: (
          <>
            {opens.length > 0 && <Opened things={opens} buildings={buildings} others={major.length} isSentence />}
            <AllEffects effects={effects} />
          </>
        ),
      })),
    ]),
    { title: "Its units", content: units.length > 0 ? <UnitLine units={units} /> : "None" },
    {
      title: "Its Elder in your Council",
      content: (
        <>
          <strong className={styles.name}>
            {elder.ref.name}, {elder.asCouncilor.ref.name}
          </strong>
          <EffectLines effects={elder.asCouncilor.effects} />
          <p className="muted">
            {elder.comesWithIt ? (
              "Comes with the Protectorate."
            ) : (
              <>
                How you get one: <NotKnown />
              </>
            )}
          </p>
          <small>
            As a partner{sameForAll.asPartner && ", like every Elder"}:{" "}
            {elder.asPartner.effects.map((line, index) => (
              <Fragment key={index}>
                {index > 0 && " · "}
                <RightLine line={line} />
              </Fragment>
            ))}
          </small>
        </>
      ),
    },
    {
      title: heroes.length > 1 ? "Its Heroes" : "Its Hero",
      content: heroes.length > 0 ? heroes.map((hero) => <HeroLine key={hero.ref.key} hero={hero} factions={major.map(({ ref }) => ref)} />) : "None",
    },
  ];
  return (
    <>
      <p className={styles.lead}>
        {[bonusesStay, workInWords(populations), !mine && populations.length > 0 && otherMealsInWords(otherMeals)].filter(Boolean).join(" ")}
      </p>
      <Rows rows={rows} />
    </>
  );
}

/** "Raider → Mighty Raider → Elite Raider": each is what the one before it can become. */
function UnitLine({ units }: { units: UnitRow[] }) {
  return (
    <ul className={styles.units}>
      {units.map(({ ref, unitClass, health, era, evolvesFrom }, index) => (
        <li key={ref.key} className={evolvesFrom && evolvesFrom.key === units[index - 1]?.ref.key ? styles.next : undefined}>
          <strong>
            <ThingLink thing={ref} />
          </strong>
          <small>
            {unitClass.name} · {health === null ? "Health not known" : `${health} Health`} · {era ? `Era\u00a0${era}` : "no fixed Era"}
          </small>
        </li>
      ))}
    </ul>
  );
}

function HeroLine({ hero: { ref, heroClass, unitClass, sources }, factions }: { hero: HeroRow; factions: Ref[] }) {
  // Everybody can meet the others.
  const only = sources.every(({ onlyFor }) => onlyFor.length > 0) ? sources.at(0)?.onlyFor : undefined;
  return (
    <p>
      <ThingLink thing={ref} />{" "}
      <span className="muted">
        {heroClass}, {unitClass.name}
        {only && (
          <>
            {" · "}
            {forWhom(only, factions)}, <Ways sources={sources} />
          </>
        )}
      </span>
    </p>
  );
}
