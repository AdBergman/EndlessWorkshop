import { Fragment, type ReactNode } from "react";
import type { BuildingRow, FactionTrait, MajorFactionAnswer, TechnologyRow, TreatiesAnswer } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { LinesInRow } from "@/game/LinesInRow";
import { Names } from "@/game/Names";
import { NotKnown } from "@/game/NotKnown";
import { eatsInWords } from "@/game/populationWords";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine, Ref } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Waiting } from "@/game/Waiting";
import { numberInWords } from "@/game/words";
import { NamesToo } from "../NamesToo";
import { AllEffects, WhatItDoes } from "../Traits";
import { whyNever } from "../treaties/treatyList";
import { isTechnologyFromTheStart, lineInWords, oncePerName } from "../words";
import { UnitNumbers } from "./UnitNumbers";
import styles from "./FactionComparison.module.css";

/** One line of the comparison: a cell for each faction, and what all of them have alike. An empty cell has nothing that the others lack. */
export interface ComparedRow {
  title: string;
  note?: string;
  cells: ReactNode[];
  shared?: ReactNode;
}

export interface ComparedGroup {
  /** The first group has none. */
  title?: string;
  rows: ComparedRow[];
}

interface Answers {
  /** Absent: on the way, or it cannot be had. */
  units?: UnitsAnswer;
  treaties?: TreatiesAnswer;
}

/** What a player asks of factions before a game: how they play, with what, and what they cannot do. */
export function groupsFor(factions: MajorFactionAnswer[], { units, treaties }: Answers): ComparedGroup[] {
  /** A row of things that each faction has some of. What all of them have stands apart, and nothing is there that nobody has. */
  function row<Thing>(
    title: string,
    of: (faction: MajorFactionAnswer) => Thing[],
    keyOf: (thing: Thing) => string,
    show: (some: Thing[]) => ReactNode,
    note?: string,
  ): ComparedRow[] {
    const lists = factions.map(of);
    if (lists.every((list) => list.length === 0)) return [];
    const isShared = (thing: Thing) => lists.every((list) => list.some((other) => keyOf(other) === keyOf(thing)));
    const shared = lists[0].filter(isShared);
    const cells = lists.map((list) => list.filter((thing) => !isShared(thing)));
    return [{ title, note, cells: cells.map((some) => some.length > 0 && show(some)), shared: shared.length > 0 && show(shared) }];
  }
  const eras = [...new Set(factions.flatMap(({ technologies }) => technologies.map(eraOf)))].sort((a, b) => a - b);
  const buildingsOf = (kind: Ref["kind"]) => (faction: MajorFactionAnswer) => faction.buildings.filter(({ ref }) => ref.kind === kind);

  return [
    {
      rows: [
        ...row("Affinity", (faction) => [faction], ({ affinity, affinityEffects }) => said(affinity, affinityEffects), ([one]) => (
          <>
            <strong>{one.affinity}</strong>
            <AllEffects effects={one.affinityEffects} />
          </>
        )),
        ...row("Traits", ({ traits }) => traits.filter((trait) => !isTechnologyFromTheStart(trait)), ({ ref, effects }) => said(ref.name, effects), (some) => <Traits traits={some} />),
        ...row("Powers", powersOf, ({ key }) => key, (some) => some.map(({ key, content }) => <div key={key}>{content}</div>)),
        ...row("Prices", ({ prices }) => prices, ({ text }) => text, (some) => some.map(({ text }) => <p key={text}>{text}</p>), "Only they pay them"),
        ...row("Population", ({ populations }) => populations, ({ ref, effects }) => said(ref.name, effects), (some) => <Peoples peoples={some} />),
        ...row("Start with", startOf, ({ thing, amount }) => `${amount} ${thing.name}`, (some) => <Start things={some} />),
        {
          title: "Units",
          note: "Without veterancy. Grey: as one step before. ?: not known.",
          cells: factions.map(({ ref }) =>
            units ? <UnitNumbers of={ref.name} units={units.units.filter(({ faction }) => faction?.key === ref.key)} /> : <Waiting path="/units" of="units" />,
          ),
        },
        ...row("Cannot have", closedTo, ({ name }) => name, (some) => <Closed things={some} />, "What most others have"),
        ...(treaties ? treatyRow(factions, treaties) : []),
      ],
    },
    {
      title: "Technologies only they have",
      rows: eras.flatMap((era) =>
        row(era === noEra ? "No fixed Era" : `Era ${era}`, ({ technologies }) => technologies.filter((one) => eraOf(one) === era), saysTechnology, (some) => (
          <Technologies technologies={some} />
        )),
      ),
    },
    {
      title: "Buildings only they have",
      rows: [
        ...row("Districts", buildingsOf("district"), saysBuilding, (some) => <Buildings buildings={some} />),
        ...row("Improvements", buildingsOf("improvement"), saysBuilding, (some) => <Buildings buildings={some} />),
      ],
    },
  ].filter(({ rows }) => rows.length > 0);
}

/* A version of a faction has things of the same name with keys of their own. They are the same when they say the same. */
const said = (name: string, effects: EffectLine[], others: { name: string }[] = []) =>
  [name, ...effects.map(lineInWords), ...others.map((one) => one.name)].join("\n");
const saysTechnology = ({ ref, effects, opens }: TechnologyRow) => said(ref.name, effects, opens);
const saysBuilding = ({ ref, era, effects }: BuildingRow) => said(`${ref.name} ${era}`, effects);
const noEra = Infinity;
const eraOf = ({ era = noEra }: TechnologyRow) => era;

/** What opens step by step, then the actions that no step opens, its stances and its seat in the Council. */
function powersOf({ gauges, actions, stances, ownSeats }: MajorFactionAnswer): { key: string; content: ReactNode }[] {
  const atSteps = new Set(gauges.flatMap(({ steps }) => steps.flatMap(({ opens }) => opens.map(({ key }) => key))));
  const others = actions.map(({ ref }) => ref).filter(({ key }) => !atSteps.has(key));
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
    ...(others.length > 0 ? [named(gauges.length > 0 ? "Other actions" : "Actions", <Names things={others} />)] : []),
    ...(stances.length > 0 ? [named("Stances", stances.map(({ name }) => name).join(", "))] : []),
    ...ownSeats.map(({ name }) => named("Council seat", name)),
  ];
}

/** What only other peoples open is a long list, so it is only counted. */
const closedTo = ({ cannotHave: { technologies, buildings, openedByPeoples } }: MajorFactionAnswer): (Ref | { name: string })[] => [
  ...buildings,
  ...technologies,
  ...(openedByPeoples.length > 0 ? [{ name: `Buildings that other peoples open, ${openedByPeoples.length} in number` }] : []),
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

function startOf({ startsWith, traits }: MajorFactionAnswer): AtTheStart[] {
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

const Technologies = ({ technologies }: { technologies: TechnologyRow[] }) => (
  <ul className={styles.list}>
    {technologies.map(({ ref, opens, opensToo, effects, gives }) => (
      <li key={ref.key}>
        <strong>
          <ThingLink thing={ref} />
        </strong>
        {opens.length + opensToo.length > 0 && (
          <div>
            Opens <NamesToo things={opens} names={opensToo} />
          </div>
        )}
        {effects.length > 0 && <EffectLines effects={effects} />}
        {gives.map((gift, index) => (
          <div key={index}>
            <GiftName gift={gift} />
          </div>
        ))}
        {opens.length + opensToo.length + effects.length + gives.length === 0 && (
          <div>
            <NotKnown />
          </div>
        )}
      </li>
    ))}
  </ul>
);

const Buildings = ({ buildings }: { buildings: BuildingRow[] }) => (
  <ul className={styles.list}>
    {buildings.map(({ ref, era, effects, givesUnits }) => (
      <li key={ref.key}>
        <strong>
          <ThingLink thing={ref} />
        </strong>
        {era !== undefined && <span className="muted"> Era {era}</span>}
        <LinesInRow effects={effects} />
        {givesUnits.map(({ unit, amount }) => (
          <div key={unit.key}>
            Gives {amount} <ThingLink thing={unit} />
          </div>
        ))}
        {effects.length + givesUnits.length === 0 && (
          <div>
            <NotKnown />
          </div>
        )}
      </li>
    ))}
  </ul>
);
