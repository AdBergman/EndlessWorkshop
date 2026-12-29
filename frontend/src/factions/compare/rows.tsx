import { Fragment, type ReactNode } from "react";
import type { BuildingRow, FactionTrait, FormsAnswer, MajorFactionAnswer, TechnologyRow, TreatiesAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { eatsInWords } from "@/game/populationWords";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine, Ref, Text } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Waiting } from "@/game/Waiting";
import { numberInWords } from "@/game/words";
import { BuildingList, TechnologyList } from "../ShortLists";
import { AllEffects, WhatItDoes } from "../Traits";
import { whyNever } from "../treaties/treatyList";
import { isTechnologyFromTheStart, lineInWords, oncePerName } from "../words";
import { buildingFacts, differencesOf, technologyFacts, type Difference, type Fact } from "./differences";
import { UnitNumbers } from "./UnitNumbers";
import styles from "./FactionComparison.module.css";

/** One line of the comparison: a cell for each faction, and what all of them have alike. An empty cell has nothing that the others lack. */
export interface ComparedRow {
  title: string;
  note?: string;
  cells: ReactNode[];
  shared?: ReactNode;
  /** A phone has no room for two of its cells beside each other. */
  isWide?: true;
}

export interface ComparedGroup {
  /** The first group has none. */
  title?: string;
  rows: ComparedRow[];
}

interface Answers {
  forms: FormsAnswer;
  /** Absent: on the way, or it cannot be had. */
  units?: UnitsAnswer;
  treaties?: TreatiesAnswer;
}

/** Rows of things that each faction has some of. What all of them have stands apart, and nothing is there that nobody has. */
const rowsFor =
  <Faction,>(factions: Faction[]) =>
  <Thing,>(
    title: string,
    of: (faction: Faction) => Thing[],
    keyOf: (thing: Thing) => string,
    show: (some: Thing[]) => ReactNode,
    note?: string,
    showShared = show,
  ): ComparedRow[] => {
    const lists = factions.map(of);
    if (lists.every((list) => list.length === 0)) return [];
    const isShared = (thing: Thing) => lists.every((list) => list.some((other) => keyOf(other) === keyOf(thing)));
    const shared = lists[0].filter(isShared);
    const cells = lists.map((list) => list.filter((thing) => !isShared(thing)));
    return [{ title, note, cells: cells.map((some) => some.length > 0 && show(some)), shared: shared.length > 0 && showShared(shared) }];
  };

/** With what they begin, and how they play. The list of all factions says both, so they are there before the answers. */
export const knownRows = (factions: Beginning[]): ComparedRow[] => [
  ...rowsFor(factions)("Start", startOf, ({ thing, amount }) => `${amount} ${thing.name}`, (some) => <Start things={some} />),
  { title: "Playstyle", cells: factions.map(({ summary }) => <GameText text={summary} />) },
];

/** What a player asks of factions before a game: with what they begin, how they play, and what they cannot do. */
export function groupsFor(factions: MajorFactionAnswer[], { forms, units, treaties }: Answers): ComparedGroup[] {
  const row = rowsFor(factions);
  const refs = factions.map(({ ref }) => ref);
  const technologies = differencesOf(refs, forms.technologies, technologyFacts);
  const buildings = differencesOf(refs, forms.buildings, buildingFacts);
  // What another one has too, in another Era or form, is not unique.
  const technologiesOf = (faction: MajorFactionAnswer) => faction.technologies.filter((one) => !isAnyOf(technologies, one));
  const eras = [...new Set(factions.flatMap((faction) => technologiesOf(faction).map(eraOf)))].sort((a, b) => a - b);
  const buildingsOf = (kind: Ref["kind"]) => (faction: MajorFactionAnswer) =>
    faction.buildings.filter((one) => one.ref.kind === kind && !isAnyOf(buildings, one));

  return [
    {
      rows: [
        ...knownRows(factions),
        ...row("Affinity", (faction) => [faction], ({ affinity, affinityEffects }) => said(affinity, affinityEffects), ([one]) => (
          <>
            <strong>{one.affinity}</strong>
            <AllEffects effects={one.affinityEffects} />
          </>
        )),
        ...row("Traits", ({ traits }) => traits.filter((trait) => !isTechnologyFromTheStart(trait)), ({ ref, effects }) => said(ref.name, effects), (some) => <Traits traits={some} />),
        ...row("Powers", powersOf, ({ key }) => key, (some) => some.map(({ key, content }) => <div key={key}>{content}</div>)),
        ...row("Unique prices", ({ prices }) => prices, ({ text }) => text, (some) => some.map(({ text }) => <p key={text}>{text}</p>)),
        ...row("Population", ({ populations }) => populations, ({ ref, effects }) => said(ref.name, effects), (some) => <Peoples peoples={some} />),
        {
          title: "Units",
          isWide: true as const,
          note: "Without veterancy. Grey: as one step before. ?: not known.",
          cells: factions.map(({ ref }) =>
            units ? <UnitNumbers of={ref.name} units={units.units.filter(({ faction }) => faction?.key === ref.key)} /> : <Waiting path="/units" of="units" />,
          ),
        },
        ...row("Not available", closedTo, ({ name }) => name, (some) => <Closed things={some} />, "Most others have it"),
        ...(treaties ? treatyRow(factions, treaties) : []),
      ],
    },
    {
      title: "Unique technologies",
      rows: eras.flatMap((era) =>
        row(era === noEra ? "No fixed Era" : `Era ${era}`, (faction) => technologiesOf(faction).filter((one) => eraOf(one) === era), saysTechnology, (some) => (
          <TechnologyList rows={some} />
        )),
      ),
    },
    { title: "Technology differences", rows: technologies.flatMap(differenceRow) },
    {
      title: "Unique buildings",
      rows: [
        ...row("Districts", buildingsOf("district"), saysBuilding, (some) => <BuildingList rows={some} eraOf={({ era }) => era} />),
        ...row("Improvements", buildingsOf("improvement"), saysBuilding, (some) => <BuildingList rows={some} eraOf={({ era }) => era} />),
      ],
    },
    { title: "Building differences", rows: buildings.flatMap(differenceRow) },
  ].filter(({ rows }) => rows.length > 0);
}

const isAnyOf = (differences: Difference[], { ref }: { ref: Ref }) => differences.some(({ name }) => name === ref.name);

/** "Stonework": "Era 1", "Era 2", and in one line what is the same in both. */
const differenceRow = ({ name, facts }: Difference) => {
  const inLines = (some: Fact[]) => some.map(({ key, content }) => <div key={key}>{content}</div>);
  const inOneLine = (some: Fact[]) =>
    some.map(({ key, content }, index) => (
      <Fragment key={key}>
        {index > 0 && ", "}
        {content}
      </Fragment>
    ));
  return rowsFor(facts)(name, (some) => some, ({ key }) => key, inLines, undefined, inOneLine);
};

/* A version of a faction has things of the same name with keys of their own. They are the same when they say the same. */
const said = (name: string, effects: EffectLine[], others: { name: string }[] = []) =>
  [name, ...effects.map(lineInWords), ...others.map((one) => one.name)].join("\n");
const saysTechnology = ({ ref, effects, opens }: TechnologyRow) => said(ref.name, effects, opens);
const saysBuilding = ({ ref, era, effects }: BuildingRow) => said(`${ref.name} ${era}`, effects);
const noEra = Infinity;
const eraOf = ({ era = noEra }: TechnologyRow) => era;

/** What opens step by step, then the powers that no step opens, its stances and its seat in the Council. */
function powersOf({ gauges, actions, otherPowers, stances, ownSeats }: MajorFactionAnswer): { key: string; content: ReactNode }[] {
  const atSteps = new Set(gauges.flatMap(({ steps }) => steps.flatMap(({ opens }) => opens.map(({ key }) => key))));
  const others = [...actions, ...otherPowers].map(({ ref }) => ref).filter(({ key }) => !atSteps.has(key));
  const named = (name: string, content: ReactNode) => ({
    key: name,
    content: (
      <>
        <strong>{name}</strong> {content}
      </>
    ),
  });
  return [
    ...gauges.map(({ name, unit, steps }) =>
      named(
        name,
        steps
          .filter(({ opens }) => opens.length > 0)
          .map(({ number, at, opens }) => (
            <div key={number}>
              {numberInWords(at)} {unit}: <Names things={opens} />
            </div>
          )),
      ),
    ),
    ...(others.length > 0 ? [named(gauges.length > 0 ? "Other faction powers" : "Faction powers", <Names things={others} />)] : []),
    ...(stances.length > 0 ? [named("Stances", stances.map(({ name }) => name).join(", "))] : []),
    ...ownSeats.map(({ name }) => named("Council seat", name)),
  ];
}

/** What only other peoples open is a long list, so it is only counted. */
const closedTo = ({ cannotHave: { technologies, buildings, openedByPeoples } }: MajorFactionAnswer): (Ref | { name: string })[] => [
  ...buildings,
  ...technologies,
  ...(openedByPeoples.length > 0 ? [{ name: `Buildings unlocked by other Populations: ${openedByPeoples.length}` }] : []),
];

function Closed({ things }: { things: ReturnType<typeof closedTo> }) {
  const refs = things.filter((thing) => "key" in thing);
  return (
    <>
      <Names things={refs} />
      {things
        .filter((thing) => !("key" in thing))
        .map(({ name }) => (
          <div key={name}>{name}</div>
        ))}
    </>
  );
}

interface AtTheStart {
  /** "Hero" */
  as: string;
  thing: Ref;
  amount: number;
}

interface Beginning {
  summary: Text;
  startsWith: Ref[];
  /** Absent in the list of all factions. Some of them are a technology. */
  traits?: FactionTrait[];
}

function startOf({ startsWith, traits = [] }: Beginning): AtTheStart[] {
  const known = traits.filter(isTechnologyFromTheStart).flatMap(({ gives }) => gives);
  return [...oncePerName(startsWith), ...known.map((thing) => ({ thing, amount: 1 }))].map((one) => ({
    ...one,
    as: one.thing.kind === "hero" ? "Hero" : one.thing.kind === "technology" ? "Technologies" : "Units",
  }));
}

const Start = ({ things }: { things: AtTheStart[] }) =>
  [...Map.groupBy(things, ({ as }) => as)].map(([as, some]) => (
    <div key={as}>
      <span className="muted">{as}</span>{" "}
      {some.map(({ thing, amount }, index) => (
        <Fragment key={thing.key}>
          {index > 0 && ", "}
          <ThingLink thing={thing} />
          {amount > 1 && ` (${amount})`}
        </Fragment>
      ))}
    </div>
  ));

/** Only where one of them can propose what another one never can. */
function treatyRow(factions: MajorFactionAnswer[], { treaties }: TreatiesAnswer): ComparedRow[] {
  const canHave = factions.map(({ ref }) => treaties.filter((treaty) => whyNever(treaty, ref).length === 0).map((treaty) => treaty.ref));
  const own = canHave.map((some) => some.filter((treaty) => !canHave.every((others) => others.includes(treaty))));
  if (own.every((some) => some.length === 0)) return [];
  return [{ title: "Treaties", note: "Not open to all of these", cells: own.map((some) => some.length > 0 && <Names things={some} />) }];
}

const Traits = ({ traits }: { traits: FactionTrait[] }) => (
  <ul className={styles.list}>
    {traits.map((trait) => (
      <li key={trait.ref.key}>
        <strong>{trait.ref.name}</strong>
        <WhatItDoes trait={trait} />
      </li>
    ))}
  </ul>
);

const Peoples = ({ peoples }: { peoples: MajorFactionAnswer["populations"] }) => (
  <ul className={styles.list}>
    {peoples.map((people) => (
      <li key={people.ref.key}>
        <strong>
          <ThingLink thing={people.ref} />
        </strong>
        <AllEffects effects={people.effects} />
        <p className="muted">{eatsInWords(people)}</p>
      </li>
    ))}
  </ul>
);
