import { use, type ReactNode } from "react";
import type { Treaty } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { LinesInRow } from "@/game/LinesInRow";
import { useMyGame } from "@/game/myGame";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { RowName } from "@/parts/RowName";
import { TitleIsUnseen } from "@/parts/titleIsUnseen";
import { phone, useMedia } from "@/parts/useMedia";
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
  /** What the heading of its group says for all of them, so that nobody has to see it again. */
  isSaid: { free: boolean; forever: boolean };
  /** Its text, without the words that all texts of its group begin with. */
  text?: Treaty["text"];
  /** Who decides, where that is not so for the whole group. */
  decides?: string;
}

/** All treaties, by when one can use them and who decides. What a whole group shares stands in its heading. */
export function TreatyTable({ treaties, found, openKey, onOpen, opened, empty }: TreatyTableProps) {
  const [{ faction }] = useMyGame();
  const onPhone = useMedia(phone);
  const groups = groupsOf(treaties).map((group) => {
    const start = sharedStart(group.treaties.flatMap(({ text }) => (text ? [text] : [])));
    const isMixed = new Set(group.treaties.map(({ signedByBoth }) => signedByBoth)).size > 1;
    const rows = group.treaties
      .filter((treaty) => found.includes(treaty))
      .map((treaty): Row => ({
        treaty,
        isSaid: { free: group.isFreeToPropose, forever: group.isForever },
        text: treaty.text && withoutStart(treaty.text, start),
        decides: isMixed ? (treaty.signedByBoth ? "Both sides sign" : "One side alone") : undefined,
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
      hideTitles={onPhone || undefined}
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
    title: "Effect",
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
    title: "Requires",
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
    title: "Propose",
    wraps: 110,
    leavesBelow: roomForPrices,
    foldsInto: "needs",
    place: "value",
    className: styles.price,
    cell: ({ treaty, isSaid }) => <Price price={pricesInWords(treaty).toPropose} isSaid={isSaid.free} />,
  },
  {
    id: "revoke",
    title: "Revoke",
    wraps: 110,
    leavesBelow: roomForPrices,
    foldsInto: "needs",
    place: "value",
    className: styles.price,
    cell: ({ treaty, isSaid }) => <Price price={pricesInWords(treaty).toRevoke} isSaid={isSaid.forever} />,
  },
];

/** @param isSaid by the heading of the group. Then it is only for who hears the table or copies it, and under the title stands a dash. */
function Price({ price: { label, amount }, isSaid }: { price: PriceLine; isSaid: boolean }) {
  const isUnseen = use(TitleIsUnseen);
  const words = (
    <>
      {label && isUnseen && <span className="muted">{label} </span>}
      <span className={label ? undefined : "muted"}>{amount}</span>
    </>
  );
  if (!isSaid) return words;
  return (
    <span className={isUnseen ? "heard" : styles.dash}>
      <span className={isUnseen ? undefined : "heard"}>{words}</span>
    </span>
  );
}
