import type { BuildingRow, FactionsAnswer, MinorFactionAnswer } from "@/game/factionTypes";
import { theFactions } from "@/game/forWhom";
import { EffectLines } from "@/game/GameText";
import { GrowingPrice } from "@/game/GrowingPrice";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import { bonusesStay, otherMealsInWords, workInWords } from "@/game/populationWords";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { UnitsOnce } from "@/game/UnitsOnce";
import { numberInWords } from "@/game/words";
import { Rows, type Row } from "../Rows";
import { AllEffects } from "../Traits";
import { lineInWords, othersInWords } from "../words";
import { CountsItsOwn } from "./CountsItsOwn";
import { ElderLines } from "./ElderLines";
import { HeroLine } from "./HeroLine";
import { Needs } from "./Needs";
import rowStyles from "../rows.module.css";

interface WhatYouGetProps {
  faction: MinorFactionAnswer;
  /** What it shares with the others. */
  answer: FactionsAnswer;
}

/** What a minor faction gives to the empire that it joins, losses among it. */
export function WhatYouGet({ faction, answer: { major, winningOver, sameForAll } }: WhatYouGetProps) {
  const { alliance, populations, buildings, elder, heroes } = faction;
  const [{ faction: mine }] = useMyGame();
  const { otherMeals, countsItsOwn } = winningOver;
  const myMeal = otherMeals.find((meal) => meal.faction.key === mine?.key);
  const isCounting = alliance.some(({ effects }) => effects.some((line) => countsItsOwn && lineInWords(line).includes(countsItsOwn)));
  const majors = major.map(({ ref }) => ref);
  const rows: Row[] = [
    {
      title: "Protectorate",
      content: (
        <>
          {alliance.map(({ traits, effects }, index) => (
            <div key={index}>
              <strong>{traits.map(({ name }) => name).join(", ")}</strong>
              <EffectLines effects={effects} />
            </div>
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
        title: populations.length > 1 ? `Per ${people.ref.name}` : "Per Population",
        content: (
          <>
            {people.effects.length > 0 ? <AllEffects effects={people.effects} /> : <NotKnown />}
            <Needs people={people} other={myMeal} />
          </>
        ),
      },
      ...people.collection.map(({ at, exceptions, opens, effects }, step) => ({
        // The next ones stand right under it.
        title: `With ${numberInWords(at)}${step === 0 ? " of its Population in your empire" : ""}`,
        note: exceptions.map((other) => `${other.at} for ${theFactions(other.factions)}`).join(", "),
        content: (
          <>
            {opens.map((thing) => (
              <Opens key={thing.key} thing={thing} building={buildings.find(({ ref }) => ref.key === thing.key)} others={major.length} />
            ))}
            <AllEffects effects={effects} />
          </>
        ),
      })),
    ]),
    { title: "Elder", content: <ElderLines elder={elder} asEvery={!!sameForAll.asPartner} /> },
    {
      title: heroes.length > 1 ? "Heroes" : "Hero",
      content: heroes.length > 0 ? heroes.map((hero) => <HeroLine key={hero.ref.key} hero={hero} factions={majors} />) : "–",
    },
  ];
  const lead = [bonusesStay, workInWords(populations), !mine && populations.length > 0 && otherMealsInWords(otherMeals)];
  return (
    <>
      <p className={rowStyles.lead}>{lead.filter(Boolean).join(" ")}</p>
      <Rows rows={rows} />
    </>
  );
}

interface OpensProps {
  thing: Ref;
  /** Undefined for anything else. */
  building?: BuildingRow;
  others: number;
}

/** A building that enough of its people open: it stands nowhere else on the page. */
const Opens = ({ thing, building, others }: OpensProps) => (
  <div>
    Unlocks <ThingLink thing={thing} />
    {building && (
      <>
        <span className="muted">
          {" "}
          (<GrowingPrice costs={building.costs} inOneLine />){building.forOthers && `. ${othersInWords(building.forOthers, others)}`}
        </span>
        <EffectLines effects={building.effects} />
        {building.givesUnits.map((units) => (
          <p key={units.unit.key}>
            Gives <UnitsOnce {...units} />
          </p>
        ))}
      </>
    )}
  </div>
);
