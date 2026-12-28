import { NothingFound } from "@/game/NothingFound";
import type { MajorFaction } from "@/game/types";
import { DataTable, type Column, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { phone, useMedia } from "@/parts/useMedia";
import columnStyles from "@/technologies/columns.module.css";
import { OpensAndGives } from "@/technologies/OpensAndGives";
import type { Empire } from "./readReport";
import { inEras, type Entry } from "./researched";
import { notToday, TechnologyName, type TableProps } from "./TechnologyName";

interface OfOneEmpireProps extends TableProps {
  entries: Entry[];
  /** Undefined when the report has no numbers of it. */
  empire?: Empire;
  faction?: MajorFaction;
}

/** What one empire researched, in its order, in the Eras of this game. */
export function OfOneEmpire({ entries, empire, faction, question, openKey, opened, isKnown, onOpen }: OfOneEmpireProps) {
  const onPhone = useMedia(phone);
  const today = entries.filter(({ technology }) => technology || !isKnown);
  const others = entries.filter((entry) => !today.includes(entry));
  const eras = inEras(empire, today);
  const groups: RowGroup<Entry>[] = [
    ...(eras ?? [{ era: 0, from: undefined, entries: today }])
      .filter((one) => one.entries.length > 0)
      .map(({ era, from, entries: some }) => ({
        id: `game-era-${era}`,
        heading: (
          <GroupHeading title={!era ? "In the order of the game" : from === undefined ? "Era 1" : `Era ${era}, from turn ${from}`} amount={some.length} />
        ),
        rows: some,
      })),
    ...(others.length > 0 ? [{ id: "not-today", heading: <GroupHeading title={notToday} amount={others.length} />, rows: others }] : []),
  ];
  const turn: Column<Entry> = {
    id: "turn",
    title: "Turn",
    numeric: true,
    place: "top",
    cell: (entry) => (onPhone ? `Turn ${entry.turn}` : entry.turn),
  };
  const name: Column<Entry> = { id: "name", title: "Technology", wraps: 170, cell: (entry) => <TechnologyName of={entry} saidBy={[entry]} onOpen={onOpen} /> };
  const gives: Column<Entry> = {
    id: "gives",
    title: "Opens and gives",
    wraps: 240,
    place: "text",
    cell: ({ technology }) =>
      technology && (
        <div className={columnStyles.gives}>
          <OpensAndGives technology={technology} faction={faction} />
        </div>
      ),
  };
  return (
    <DataTable
      label="Technologies by turn"
      columns={onPhone ? [name, turn, gives] : isKnown ? [turn, name, gives] : [turn, name]}
      rows={groups.flatMap(({ rows }) => rows)}
      groups={eras || others.length > 0 ? groups : undefined}
      rowKey={({ id }) => id}
      openKey={openKey && entries.find(({ technology }) => technology?.ref.key === openKey)?.id}
      opened={opened}
      empty={<NothingFound one="technology" question={question} />}
    />
  );
}
