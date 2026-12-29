import type { ReactNode } from "react";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, MinorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { LinesInRow } from "@/game/LinesInRow";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import { aboutWord } from "@/game/Word";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { RowName } from "@/parts/RowName";
import { WithoutTitle } from "@/parts/WithoutTitle";
import { isAmong, usualOf } from "../words";
import { Needs } from "./Needs";
import { neededFor, needsInWords } from "./words";

interface MinorTableProps {
  /** Undefined while it is on the way. */
  answer?: FactionsAnswer;
  found: MinorFactionLine[];
  openKey?: string;
  onOpen: (key: string) => void;
  /** The details of the open row. */
  opened: ReactNode;
  empty: ReactNode;
}

/** What each minor faction gives, those that attack nobody first. */
export function MinorTable({ answer, found, openKey, onOpen, opened, empty }: MinorTableProps) {
  const [{ faction }] = useMyGame();
  const groups = (answer?.tempers ?? []).map(({ ref: { key, name }, says }) => {
    const rows = found.filter(({ temper }) => temper.key === key);
    const heading = <GroupHeading title={name} amount={rows.length} />;
    return { id: key, rows, heading, under: <p><GameText text={says[0]} /></p> };
  });
  return (
    <DataTable
      label="Minor factions"
      columns={columnsFor(onOpen, answer, faction)}
      rows={found}
      groups={groups.filter(({ rows }) => rows.length > 0)}
      rowKey={({ ref }) => ref.key}
      hasKeys
      roomForKeys={1180}
      openKey={openKey}
      opened={opened}
      empty={empty}
    />
  );
}

/** @param faction the one of the reader, for whom some things are different */
function columnsFor(onOpen: (key: string) => void, answer?: FactionsAnswer, faction?: { key: string }): Column<MinorFactionLine>[] {
  const { minor = [], major = [], winningOver, sameForAll } = answer ?? {};
  const peoples = minor.flatMap(({ populations }) => populations);
  const myMeal = winningOver?.otherMeals.find((meal) => meal.faction.key === faction?.key);
  const need = usualOf(peoples.flatMap((people) => needsInWords(people, myMeal) ?? []));
  const first = usualOf(peoples.flatMap(({ collection }) => collection.slice(0, 1)).map((step) => neededFor(step, faction)));
  const me = major.find(({ ref }) => ref.key === faction?.key)?.ref;
  const isClosed = me && sameForAll?.joining && !isAmong(sameForAll.joining.populationFor, me);
  // What the reader's faction cannot have stands back.
  const ofPeople = isClosed ? "muted" : undefined;
  return [
    {
      id: "name",
      title: "Minor faction",
      wraps: 200,
      cell: ({ ref }) => <RowName name={ref.name} icon={emblemOf(ref)} onOpen={() => onOpen(ref.key)} />,
    },
    {
      id: "protectorate",
      title: "Protectorate",
      hint: aboutWord("GameProtectorate"),
      wraps: 240,
      place: "text",
      cell: ({ alliance }) => alliance.map(({ effects }, index) => <LinesInRow key={index} effects={effects} />),
    },
    {
      id: "people",
      title: "Per Population",
      wraps: 200,
      place: "text",
      className: ofPeople,
      cell: ({ populations }) =>
        populations.map((people) => (
          <div key={people.ref.key}>
            {people.effects.length > 0 ? <LinesInRow effects={people.effects} /> : <NotKnown />}
            {needsInWords(people, myMeal) !== need && <Needs people={people} other={myMeal} />}
          </div>
        )),
    },
    {
      id: "step",
      title: first === undefined ? "Bonus" : `With ${first} of its Population in your empire`,
      wraps: 240,
      leavesBelow: 890,
      foldsInto: "people",
      place: "text",
      className: ofPeople,
      cell: ({ populations, buildings }) =>
        populations.map(({ ref, collection: [step] }) => {
          if (!step) return null;
          const needed = neededFor(step, faction);
          return (
            <div key={ref.key}>
              {needed !== first ? (
                <div className="muted">With {needed}</div>
              ) : (
                <WithoutTitle>
                  <div className="muted">With {needed} of its Population in your empire</div>
                </WithoutTitle>
              )}
              {step.opens.map((thing) => (
                <div key={thing.key}>
                  Unlocks <ThingLink thing={thing} />
                  <LinesInRow effects={buildings.find((building) => building.ref.key === thing.key)?.effects ?? []} />
                </div>
              ))}
              <LinesInRow effects={step.effects} />
            </div>
          );
        }),
    },
    {
      id: "units",
      title: "Units",
      wraps: 120,
      leavesBelow: 1010,
      foldsInto: "name",
      place: "top",
      cell: ({ units, unitClasses }) => (
        <>
          {units.length > 0 && (
            <>
              <WithoutTitle>
                <span className="muted">Units: </span>
              </WithoutTitle>
              <ThingLink thing={units[0]} />
            </>
          )}
          <div className="muted">{unitClasses.map(({ name }) => name).join(", ")}</div>
        </>
      ),
    },
  ];
}
