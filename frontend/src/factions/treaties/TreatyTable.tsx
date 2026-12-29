import type { ReactNode } from "react";
import type { Treaty } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { LinesInRow } from "@/game/LinesInRow";
import { useMyGame } from "@/game/myGame";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { RowName } from "@/parts/RowName";
import { WithoutTitle } from "@/parts/WithoutTitle";
import { treatyIcon } from "./treatyIcons";
import { canBeDeclaredTo, groupsOf, whyNever } from "./treatyList";
import { TreatyNeeds } from "./TreatyNeeds";
import { alsoIn, howLong, pricesInWords, sharedStart, withoutStart, type PriceLine } from "./words";
import styles from "./TreatyTable.module.css";

interface TreatyTableProps {
  treaties: Treaty[];
  found: Treaty[];
  openKey?: string;
  onOpen: (key: string) => void;
  /** The details of the open row. */
  opened: ReactNode;
  empty: ReactNode;
}

interface Row {
  treaty: Treaty;
  /** Its text, without the words that all texts of its group begin with. */
  text?: Treaty["text"];
  /** Who decides, where that is not so for the whole group. */
  decides?: string;
}

/** All treaties, by when one can use them and who decides. What a whole group shares stands in its heading. */
export function TreatyTable({ treaties, found, openKey, onOpen, opened, empty }: TreatyTableProps) {
  const [{ faction }] = useMyGame();
  const groups = groupsOf(treaties).map((group) => {
    const start = sharedStart(group.treaties.flatMap(({ text }) => (text ? [text] : [])));
    const isMixed = new Set(group.treaties.map(({ signedByBoth }) => signedByBoth)).size > 1;
    const rows = group.treaties
      .filter((treaty) => found.includes(treaty))
      .map((treaty): Row => ({
        treaty,
        text: treaty.text && withoutStart(treaty.text, start),
        decides: isMixed ? (treaty.signedByBoth ? "Both sides sign" : "You decide alone") : undefined,
      }));
    return { id: group.title, rows, heading: <GroupHeading title={group.title} amount={rows.length} note={group.shared.join(", ")} /> };
  });
  /** Those that the faction of the reader can never have. */
  const isClosed = ({ treaty }: Row) => whyNever(treaty, faction).length > 0 && !!faction && !canBeDeclaredTo(treaty, faction);
  return (
    <DataTable
      label="Treaties"
      columns={columnsFor(onOpen, faction)}
      rows={groups.flatMap(({ rows }) => rows)}
      groups={groups.filter(({ rows }) => rows.length > 0)}
      rowKey={({ treaty }) => treaty.ref.key}
      rowClass={(row) => (isClosed(row) ? styles.closed : undefined)}
      hasKeys
      roomForKeys={1220}
      openKey={openKey}
      opened={opened}
      empty={empty}
    />
  );
}

/** So wide the table has to be for two columns of prices. */
const roomForPrices = 1020;

/** @param faction the one of the reader */
const columnsFor = (onOpen: (key: string) => void, faction?: { key: string }): Column<Row>[] => [
  {
    id: "name",
    title: "Treaty",
    wraps: 200,
    cell: ({ treaty, decides }) => (
      <RowName
        name={treaty.ref.name}
        icon={treatyIcon(treaty.ref)}
        note={[howLong(treaty), decides, alsoIn(treaty)].filter(Boolean).join(", ")}
        onOpen={() => onOpen(treaty.ref.key)}
      />
    ),
  },
  {
    id: "does",
    title: "What it does",
    wraps: 270,
    place: "text",
    cell: ({ treaty: { effects }, text }) => (
      <>
        {text && <GameText text={text} />}
        <LinesInRow effects={effects} />
      </>
    ),
  },
  {
    id: "needs",
    title: "What it needs first",
    wraps: 215,
    place: "text",
    className: styles.needs,
    cell: ({ treaty }) => {
      const closed = whyNever(treaty, faction);
      return <TreatyNeeds treaty={treaty} closed={closed} isForOthers={closed.length > 0 && !!faction && canBeDeclaredTo(treaty, faction)} />;
    },
  },
  {
    id: "propose",
    title: "To propose",
    wraps: 110,
    leavesBelow: roomForPrices,
    foldsInto: "needs",
    place: "value",
    cell: ({ treaty }) => (
      <>
        <WithoutTitle>
          <span className="muted">To propose: </span>
        </WithoutTitle>
        {pricesInWords(treaty).toPropose.amount}
      </>
    ),
  },
  {
    id: "revoke",
    title: "To revoke",
    wraps: 110,
    leavesBelow: roomForPrices,
    foldsInto: "needs",
    place: "value",
    cell: ({ treaty }) => {
      const { label, amount }: PriceLine = pricesInWords(treaty).toRevoke;
      return (
        <>
          {/* Without a price the words say it themselves: "Free to revoke". */}
          {label && (
            <WithoutTitle>
              <span className="muted">{label}: </span>
            </WithoutTitle>
          )}
          {treaty.toRevoke ? amount : <span className="muted">{amount}</span>}
        </>
      );
    },
  },
];
