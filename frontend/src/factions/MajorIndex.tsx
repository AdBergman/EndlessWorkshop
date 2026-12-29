import { useEffect, type ReactNode } from "react";
import { addressOf } from "@/app/addresses";
import { pages } from "@/app/pages";
import { useAddress } from "@/app/useAddress";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { listed } from "@/game/listed";
import { useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { TakeAlong } from "@/game/TakeAlong";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { Waiting } from "@/game/Waiting";
import { DataTable, type Column } from "@/parts/DataTable";
import { Link } from "react-router-dom";
import { Filtered } from "@/parts/Filtered";
import { RowName } from "@/parts/RowName";
import { sorted, sortingFrom } from "@/parts/sorted";
import { comparing } from "./compare/address";
import { asOverview } from "./MajorOverview";
import type { ViewProps } from "./views";
import { beginningOf, howHard, oncePerName } from "./words";
import styles from "./MajorIndex.module.css";

const path = "/factions";
const nothingYet: MajorFactionLine[] = [];

/** The factions that a player can choose, as a table. A press on one leads to its page. */
export function MajorTable({ tabs }: ViewProps) {
  const { params, go, adjust, addressWith } = useAddress();
  // Whoever sees this list goes to one of them next.
  useEffect(() => void pages.faction(), []);
  const factions = useExtraOrFailure<FactionsAnswer>(path).answer?.major ?? nothingYet;
  const [{ faction }] = useMyGame();
  const sorting = sortingFrom(params.get("sort"));
  const isMine = ({ ref }: MajorFactionLine) => ref.key === faction?.key;
  const columns = columnsFor(isMine);
  // The own one, and then those that are easier to play.
  const rows = factions.toSorted((a, b) => Number(isMine(b)) - Number(isMine(a)) || howHard(a) - howHard(b));
  return (
    <Filtered
      title={rows.length > 0 ? `${rows.length} factions` : "Factions"}
      tabs={tabs}
      whole={
        <>
          <Link to={addressWith(asOverview)}>Overview</Link>
          <button onClick={() => go(comparing([]))}>Compare</button>
          <TakeAlong name="factions" table="Major factions" />
        </>
      }
    >
      <DataTable
        label="Major factions"
        columns={columns}
        rows={sorted(rows, columns, sorting)}
        rowKey={({ ref }) => ref.key}
        hasKeys
        roomForKeys={1180}
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        empty={<Waiting path={path} of="factions" />}
      />
    </Filtered>
  );
}

const columnsFor = (isMine: (faction: MajorFactionLine) => boolean): Column<MajorFactionLine>[] => [
  {
    id: "name",
    title: "Faction",
    wraps: 210,
    sortValue: ({ ref }) => ref.name,
    cell: (faction) => (
      <RowName
        name={faction.ref.name}
        icon={emblemOf(faction.ref)}
        link={{ to: addressOf(faction.ref) }}
        note={isMine(faction) ? "Your faction" : faction.variantOf && `A version of the ${faction.variantOf.name}`}
      />
    ),
  },
  {
    id: "archetype",
    title: "Type",
    leavesBelow: 930,
    foldsInto: "name",
    place: "top",
    sortValue: ({ archetype }) => archetype,
    cell: ({ archetype }) => archetype,
  },
  { id: "difficulty", title: "Difficulty", place: "value", lowestFirst: true, sortValue: howHard, cell: ({ difficulty }) => difficulty },
  {
    id: "plays",
    title: "Playstyle",
    wraps: 295,
    place: "text",
    className: styles.plays,
    cell: ({ summary }) => <GameText text={beginningOf(summary)} />,
  },
  {
    id: "start",
    title: "Start",
    wraps: 220,
    place: "text",
    cell: ({ startsWith }) => {
      const those = (kind: Ref["kind"]) => startsWith.filter((thing) => thing.kind === kind);
      return (
        <>
          <Start name="Hero" things={those("hero")} />
          <Start name="Units" things={those("unit")} />
          <Start name="Technologies" things={those("technology")} />
        </>
      );
    },
  },
];

/** "Units Larva (2) and Necrodrone". */
export const Start = ({ name, things }: { name: string; things: Ref[] }): ReactNode =>
  things.length > 0 && (
    <div>
      <span className="muted">{name}</span>{" "}
      {listed(
        oncePerName(things).map(({ thing, amount }) => (
          <>
            <ThingLink thing={thing} />
            {amount > 1 && ` (${amount})`}
          </>
        )),
      )}
    </div>
  );
