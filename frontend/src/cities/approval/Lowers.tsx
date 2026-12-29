import type { ReactNode } from "react";
import type { CitiesAnswer } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import type { Named } from "@/game/named";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { Approval, Vocation } from "@/game/types";
import { allOf, anyOf, signed, turns } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { Notes } from "@/parts/HowItWorks";
import { AllLosses } from "./AllLosses";
import styles from "./Approval.module.css";
import { Section } from "./Section";
import { approvalOf, changeInWords } from "./words";

interface LowersProps {
  approval: Approval;
  answer: CitiesAnswer;
  /** Who reads it. */
  faction?: Named;
}

interface Cause {
  key: string;
  name: ReactNode;
  note?: string;
  /** One fact a line. */
  takes: ReactNode[];
  /** What a player can do about it, and what that costs. */
  ways: string[];
}

/** "Why is my Approval falling?" */
export function Lowers({ approval, answer, faction }: LowersProps) {
  const { vocations } = approval;
  const free = vocations.find((one) => !one.whenFull && approvalOf(one) === 0);
  const causes = [...ofGrowth(approval, free, faction), ...ofCities(approval), ...ofPlaces(approval, answer, faction), ...ofTheRest(approval)];
  return (
    <Section id="lowers" title="What lowers it" begins={<Example approval={approval} faction={faction} />}>
      <DataTable label="What lowers Approval" columns={columns} rows={causes} rowKey={({ key }) => key} empty={undefined} />
      <Notes>
        {free && (
          <p>
            {free.name} cost no Approval. What a move gives is before other bonuses, and only while the {free.name} have a free slot.
          </p>
        )}
      </Notes>
      <AllLosses losses={approval.losses} improvements={answer.improvements} faction={faction} />
    </Section>
  );
}

const columns: Column<Cause>[] = [
  {
    id: "cause",
    title: "Cause",
    className: styles.first,
    cell: ({ name, note }) => (
      <>
        <strong className={styles.name}>{name}</strong>
        {note && <small>{note}</small>}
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
    title: "What you can do, and what it costs",
    wraps: 300,
    place: "text",
    cell: ({ ways }) => ways.map((way) => <div key={way}>{way}</div>),
  },
];

/** The people of a City, by what they work as. */
function ofGrowth({ vocations }: Approval, free: Vocation | undefined, faction?: Named): Cause[] {
  const move = (from: Vocation, of?: Named) => (free && !from.whenFull ? changeInWords(from, free, of) : undefined);
  return vocations.flatMap((vocation) => {
    const amount = approvalOf(vocation, faction);
    const others = vocation.exceptions.filter((one) => !faction || one.faction.key === faction.key);
    if (amount >= 0 && !others.some(({ own }) => own && own.approval < 0)) return [];
    const moved = move(vocation, faction);
    return {
      key: vocation.name,
      name: vocation.name,
      takes: [
        `${signed(amount)} for each`,
        ...others.flatMap(({ faction: of, own }) => {
          const theirs = approvalOf(vocation, of);
          const said = [theirs !== amount && `${signed(theirs)} for each`, own && `${signed(own.approval)} more for each ${own.people.name}`];
          const words = said.filter(Boolean).join(", ");
          return words ? `${faction ? "" : `For the ${of.name} `}${words}` : [];
        }),
      ],
      ways: [
        ...(vocation.whenFull ? ["Only whoever finds no free slot in the others is one of them"] : []),
        ...(moved ? [`Move one to the ${free!.name}: ${moved}`] : []),
        ...(moved && !faction ? others.map((one) => `For the ${one.faction.name}: ${move(vocation, one.faction)}`) : []),
      ],
    };
  });
}

const ofCities = ({ cityCap: { first, further } }: Approval): Cause[] => [
  {
    key: "city-cap",
    name: "Cities above your City Cap",
    note: "Occupied Cities count too",
    takes: first !== null && further !== null ? [`${signed(-first)} in every City and Camp for the first, ${signed(-further)} more for each further one`] : [<NotKnown />],
    ways: ["Attach a Territory instead of founding a City"],
  },
];

/** What stands or lies beside something else. */
function ofPlaces({ noneByWater }: Approval, { districts }: CitiesAnswer, faction?: Named): Cause[] {
  const dry = noneByWater.filter(({ key }) => !faction || key === faction.key);
  return [
    ...districts.flatMap(({ building, adjacency }) =>
      adjacency.flatMap(({ of, amount, beside }) =>
        of === "approval" && amount && amount < 0
          ? { key: building.ref.key, name: building.ref.name, note: `beside ${anyOf(beside.map(({ name }) => name))}`, takes: [signed(amount)], ways: [] }
          : [],
      ),
    ),
    ...(dry.length > 0
      ? [
          {
            key: "water",
            name: "A tile beside a River or Lake",
            note: faction ? undefined : `For the ${allOf(dry.map(({ name }) => name))}`,
            takes: ["It gives none, nor any other yield"],
            ways: [],
          },
        ]
      : []),
  ];
}

function ofTheRest({ losses, fromEvents }: Approval): Cause[] {
  const worst = losses.find(({ by }) => by.kind === "status");
  return [
    ...(worst?.lines[0] ? [{ key: worst.by.key, name: <ThingLink thing={worst.by} />, takes: [<GameText text={worst.lines[0].text} />], ways: [] }] : []),
    ...fromEvents.map((some) => ({
      key: `events ${some.turns}`,
      name: "Some events",
      takes: [`${anyOf(some.amounts.map(signed))} for ${turns(some.turns)}`],
      ways: [],
    })),
    { key: "war", name: "War Fatigue, and a lack of Dust", takes: [<NotKnown />], ways: [] },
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
