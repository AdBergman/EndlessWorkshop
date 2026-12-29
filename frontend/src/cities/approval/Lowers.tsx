import type { ReactNode } from "react";
import type { CitiesAnswer } from "@/game/cityTypes";
import { GameLine, GameText } from "@/game/GameText";
import type { Named } from "@/game/named";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import { isFor } from "@/game/isFor";
import type { Approval, ApprovalCause, Ref, Vocation } from "@/game/types";
import { allOf, anyOf, signed } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { Notes } from "@/parts/HowItWorks";
import styles from "./Approval.module.css";
import { Folds } from "./Folds";
import { Section } from "./Section";
import { approvalOf, changeAsText, forATime } from "./words";

interface LowersProps {
  approval: Approval;
  answer: CitiesAnswer;
  factions: Ref[];
  /** Who reads it. */
  faction?: Named;
}

interface Cause {
  key: string;
  name: ReactNode;
  /** One fact a line. */
  notes?: string[];
  /** One fact a line. */
  takes: ReactNode[];
  /** What a player can do about it, and what that costs. */
  ways?: ReactNode[];
}

/** "Why is my Approval falling?" */
export function Lowers({ approval, answer, factions, faction }: LowersProps) {
  const { vocations, losses } = approval;
  const free = vocations.find((one) => !one.whenFull && approvalOf(one) === 0);
  const worst = losses.find((loss) => loss.by.kind === "status" && isFor(loss, faction));
  const ownPeople = vocations
    .flatMap(({ exceptions }) => exceptions)
    .flatMap(({ faction: of, own }) => (own && (!faction || of.key === faction.key) ? own.people.key : []));
  const others = losses.filter((loss) => loss !== worst && !ownPeople.includes(loss.by.key));
  const causes = [...ofGrowth(approval, free, faction), ...ofCities(approval), ...ofPlaces(approval, answer, faction), ...ofTheRest(approval, worst)];
  return (
    <Section id="lowers" title="Losses" begins={<Example approval={approval} faction={faction} />}>
      <DataTable label="Losses" columns={columns} rows={causes} rowKey={({ key }) => key} empty={undefined} />
      <Notes>
        {free && (
          <p>
            {free.name} cost no Approval. A move needs a free slot. Its numbers are before other bonuses.
          </p>
        )}
      </Notes>
      {/* What the table says already is left out. */}
      <Folds causes={others} improvements={answer.improvements} factions={factions} faction={faction} />
    </Section>
  );
}

const columns: Column<Cause>[] = [
  {
    id: "cause",
    title: "Source",
    className: styles.first,
    cell: ({ name, notes = [] }) => (
      <>
        <strong className={styles.name}>{name}</strong>
        {notes.map((note) => (
          <small key={note}>{note}</small>
        ))}
      </>
    ),
  },
  {
    id: "takes",
    title: "Approval",
    wraps: 200,
    place: "text",
    className: styles.second,
    cell: ({ takes }) => takes.map((line, index) => <div key={index}>{line}</div>),
  },
  {
    id: "ways",
    title: "Remedy and cost",
    wraps: 300,
    place: "text",
    cell: ({ ways }) => ways?.map((way, index) => <div key={index}>{way}</div>),
  },
];

/** The people of a City, by what they work as. */
function ofGrowth({ vocations }: Approval, free: Vocation | undefined, faction?: Named): Cause[] {
  const move = (from: Vocation, of?: Named) => (free && !from.whenFull ? <GameText text={changeAsText(from, free, of)} /> : undefined);
  return vocations.flatMap((vocation) => {
    const amount = approvalOf(vocation, faction);
    const others = vocation.exceptions.filter((one) => !faction || one.faction.key === faction.key);
    if (amount >= 0 && !others.some(({ own }) => own && own.approval < 0)) return [];
    const moved = move(vocation, faction);
    return {
      key: vocation.name,
      name: <GameLine text={[{ text: vocation.name }]} />,
      takes: [
        `${signed(amount)} each`,
        ...others.flatMap(({ faction: of, own }) => {
          const theirs = approvalOf(vocation, of);
          const said = [theirs !== amount && `${signed(theirs)} each`, own && `${signed(own.approval)} more for each ${own.people.name}`];
          const words = said.filter(Boolean).join(", ");
          return words ? `${faction ? "" : `${of.name}: `}${words}` : [];
        }),
      ],
      ways: [
        ...(vocation.whenFull ? ["Only when all other slots are full"] : []),
        ...(moved ? [<>Move one to the {free!.name}: {moved}</>] : []),
        ...(moved && !faction ? others.map((one) => <>{one.faction.name}: {move(vocation, one.faction)}</>) : []),
      ],
    };
  });
}

const ofCities = ({ cityCap: { first, further } }: Approval): Cause[] => [
  {
    key: "city-cap",
    name: "Overexpansion",
    notes: ["Cities above your City Cap", "Occupied Cities count too"],
    takes:
      first !== null && further !== null
        ? [`${signed(-first)} in every City and Camp for the first`, `${signed(-further)} more for each further one`]
        : [<NotKnown />],
    ways: ["Attach a Territory instead of founding a City"],
  },
];

/** What stands or lies beside something else. */
function ofPlaces({ noneByWater }: Approval, { districts }: CitiesAnswer, faction?: Named): Cause[] {
  const dry = noneByWater.filter(({ key }) => !faction || key === faction.key);
  return [
    ...districts
      .filter(({ building }) => isFor(building, faction))
      .flatMap(({ building, adjacency }) =>
        adjacency.flatMap(({ of, amount, beside }) =>
          of === "approval" && amount && amount < 0
            ? { key: building.ref.key, name: building.ref.name, notes: [`beside ${anyOf(beside.map(({ name }) => name))}`], takes: [signed(amount)] }
            : [],
        ),
      ),
    ...(dry.length > 0
      ? [
          {
            key: "water",
            name: "Tile beside a River or Lake",
            notes: faction ? [] : [`Only ${allOf(dry.map(({ name }) => name))}`],
            takes: ["No Approval, no yields"],
          },
        ]
      : []),
  ];
}

function ofTheRest({ takenByEvents }: Approval, worst?: ApprovalCause): Cause[] {
  return [
    ...(worst?.lines[0]
      ? [{ key: worst.by.key, name: <ThingLink thing={worst.by} />, takes: [<GameText text={worst.lines[0].text} />] }]
      : []),
    ...takenByEvents.map((some) => ({ key: `events ${some.turns}`, name: "Events", takes: [<GameText text={forATime(some)} />] })),
    { key: "war", name: "War Fatigue, lack of Dust", takes: [<NotKnown />] },
  ];
}

/** Where a City begins, and how few people without anything that raises Approval are enough for the lowest level. */
function Example({ approval: { start, steps, vocations }, faction }: Pick<LowersProps, "approval" | "faction">) {
  if (start === null) return null;
  const working = vocations.filter(({ whenFull }) => !whenFull);
  const cost = Math.min(...working.map((one) => approvalOf(one, faction)));
  const [lowest, next] = steps;
  // Its own people cost more, so for such a faction it would be a wrong number.
  const hasOwn = working.some(({ exceptions }) => exceptions.some((one) => one.own && one.faction.key === faction?.key));
  const isShown = next && start >= next.from && cost < 0 && !hasOwn;
  const people = isShown ? Math.floor((start - next.from) / -cost) + 1 : 0;
  return (
    <p>
      Every City starts with {start} Approval.
      {isShown && (
        <>
          {" "}
          With {people} {allOf(working.filter((one) => approvalOf(one, faction) === cost).map(({ name }) => name))} and nothing that raises it: {start} −{" "}
          {people * -cost} = {start + people * cost}, {lowest.name}.
        </>
      )}
    </p>
  );
}
