import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Emblem } from "@/game/Emblem";
import { EffectLines, GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { DataTable, type Column, type Sorting } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { RowButton } from "@/parts/RowButton";
import { sorted } from "@/parts/sorted";
import { WithoutTitle } from "@/parts/WithoutTitle";
import { AllEffects, WhatItDoes } from "../Traits";
import { isAmong } from "../words";
import { Brings } from "./Brings";
import { Closes } from "./Closes";
import type { OwnFaction } from "./ownFaction";
import { isMine, onlyUnitsOf, whatIsAgainst, type PartForSale, type PartGroup } from "./partsForSale";
import styles from "./PartTable.module.css";
import { affinitiesInWords, pointsInWords, the, withTheFactions } from "./words";

export const tableName = "Parts of a custom faction";

interface PartTableProps {
  /** Undefined while it is on the way. */
  answer?: CustomFactionAnswer;
  groups: PartGroup[];
  shown: PartForSale[];
  own: OwnFaction;
  /** Under the heading of the affinities: what takes all parts of a faction of the game at once. */
  start?: ReactNode;
  onTake: (part: PartForSale) => void;
  sorting?: Sorting;
  onSort: (sort: string | null) => void;
  openKey?: string;
  onOpen: (key: string) => void;
  /** The details of the open row. */
  opened: ReactNode;
  empty: ReactNode;
}

/** All that a faction can be put together from, in groups, or in one list by the points. */
export function PartTable({ answer, groups, shown, own, start, onTake, sorting, onSort, openKey, onOpen, opened, empty }: PartTableProps) {
  const isSorted = sorting?.column === points.id;
  const groupOf = (part: PartForSale) => groups.find(({ parts }) => parts.includes(part))!;
  /** An affinity has the name of its faction, and in some groups no part stands with any. There the effect has the room of the column. */
  const namesFactions = (part: PartForSale) => !part.affinity && (isSorted || groupOf(part).parts.some(({ factions }) => factions.length > 0));
  const who: Column<PartForSale> = {
    id: "who",
    title: "Factions",
    wraps: 150,
    leavesBelow: 950,
    foldsInto: "does",
    place: "text",
    cell: (part) => namesFactions(part) && <Factions factions={part.factions} />,
  };
  const columns: Column<PartForSale>[] = [
    {
      id: "name",
      title: "Part",
      className: styles.parts,
      // "Order of Zelevas" beside its box and its emblem.
      wraps: 260,
      cell: (part) => (
        <Name part={part} own={own} onTake={() => onTake(part)} onOpen={() => onOpen(part.ref.key)}>
          {/* Without a heading above. */}
          {isSorted && groupOf(part).title}
        </Name>
      ),
    },
    {
      id: "does",
      title: "Effect",
      wraps: 245,
      place: "text",
      takesOver: (part) => (namesFactions(part) ? undefined : who.id),
      cell: (part) => <Does {...part} />,
    },
    ...(shown.some(namesFactions) ? [who] : []),
    { id: "limits", title: "Limits", wraps: 185, place: "text", cell: (part) => answer && <Limits part={part} answer={answer} own={own} /> },
    points,
  ];
  const rows = isSorted ? sorted(shown, columns, sorting) : shown;
  return (
    <DataTable
      label={tableName}
      columns={columns}
      rows={rows}
      groups={
        isSorted
          ? undefined
          : groups
              .map(({ id, title, note, parts }) => {
                const those = parts.filter((part) => shown.includes(part));
                const heading = <GroupHeading title={title} amount={those.length} note={note} />;
                return { id, rows: those, heading, under: id === "affinity" && start };
              })
              .filter((group) => group.rows.length > 0)
      }
      rowKey={({ ref }) => ref.key}
      hasKeys
      roomForKeys={1180}
      pickedKeys={shown.filter((part) => isMine(part, own)).map(({ ref }) => ref.key)}
      sorting={sorting}
      // The third press brings the groups back.
      onSort={(sort) => onSort(isSorted && sorting.down ? null : sort)}
      openKey={openKey}
      opened={opened}
      empty={empty}
    />
  );
}

/** A cheap one is easier to take than a dear one. */
const points: Column<PartForSale> = {
  id: "points",
  title: "Points",
  numeric: true,
  lowestFirst: true,
  place: "top",
  sortValue: ({ points }) => points,
  cell: ({ points }) => (
    <>
      {pointsInWords(points)}
      <span className={styles.onPhone}> points</span>
    </>
  ),
};

interface NameProps {
  part: PartForSale;
  own: OwnFaction;
  onTake: () => void;
  onOpen: () => void;
  /** Under the name. */
  children: ReactNode;
}

/** The box stands where other tables have an icon. */
function Name({ part, own, onTake, onOpen, children }: NameProps) {
  const { words, isLocked } = whatIsAgainst(part, own);
  return (
    <div className={styles.part}>
      {/* The label is what a finger can hit. A locked box is not disabled: the keyboard still finds it, and a screen reader says why. */}
      <label>
        <input
          type="checkbox"
          aria-label={`Take ${part.ref.name}`}
          aria-disabled={isLocked || undefined}
          aria-describedby={words.length > 0 ? whyPlace(part) : undefined}
          checked={isMine(part, own)}
          onChange={() => !isLocked && onTake()}
        />
      </label>
      <div>
        <div className={styles.named}>
          {part.affinity && <Emblem faction={part.ref} />}
          <RowButton onClick={onOpen}>{part.ref.name}</RowButton>
        </div>
        {children && <small>{children}</small>}
      </div>
    </div>
  );
}

/** Where a row says why its box is locked. */
const whyPlace = ({ ref }: PartForSale) => `why-${ref.key}`;

const Factions = ({ factions }: Pick<PartForSale, "factions">) => (
  <>
    <WithoutTitle>
      <span className="muted">Factions: </span>
    </WithoutTitle>
    {factions.map((faction) => (
      <span key={faction.key} className={styles.faction}>
        <Emblem faction={faction} /> <ThingLink thing={faction} />
      </span>
    ))}
    {factions.length === 0 && <span className="muted">–</span>}
  </>
);

function Does({ affinity, units, battleAffinity, people, trait }: PartForSale) {
  // The game has a sentence for most of them.
  if (affinity) return affinity.text ? <p><GameText text={affinity.text} /></p> : <AllEffects effects={affinity.effects} />;
  if (units) return <Link to={`/units?faction=${encodeURIComponent(units.faction.key)}`}>The units of {the(units.faction)}</Link>;
  if (battleAffinity) return <WhatItDoes trait={battleAffinity.trait} />;
  if (people) return <AllEffects effects={people.effects} />;
  if (!trait) return null;
  const { technology, closes } = trait;
  return (
    <>
      <WhatItDoes trait={trait.trait} />
      {technology && technology.unlocks.length > 0 && (
        <p>
          Unlocks <Names things={technology.unlocks} />
        </p>
      )}
      {technology && <EffectLines effects={technology.effects} />}
      {closes.length > 0 && <Closes closes={closes} />}
    </>
  );
}

/** Which affinities and which other parts it goes with, first of all what is against taking it now. */
function Limits({ part, answer, own }: { part: PartForSale; answer: CustomFactionAnswer; own: OwnFaction }) {
  const { words: why } = whatIsAgainst(part, own);
  return (
    <>
      {why.length > 0 && (
        <p id={whyPlace(part)} className={styles.why}>
          {why.join(". ")}
        </p>
      )}
      <Always {...part} answer={answer} own={own} why={why} />
    </>
  );
}

interface AlwaysProps extends PartForSale {
  answer: CustomFactionAnswer;
  own: OwnFaction;
  /** What is said already. */
  why: string[];
}

/** What is so whatever the player has. */
function Always({ affinity, units, trait, answer, own, why }: AlwaysProps) {
  if (affinity) {
    const only = onlyUnitsOf(affinity, answer);
    return (
      <>
        {only && <p>Only Units: {only.ref.name}</p>}
        {affinity.brings.length > 0 && (
          <p>
            Gives <Brings affinity={affinity} answer={answer} />
          </p>
        )}
      </>
    );
  }
  const isNew = (words: string) => !why.some((one) => one.startsWith(words));
  if (units) return units.onlyFor.length > 0 && isNew("Only with") && <p>Only with the affinity of {withTheFactions(units.onlyFor)}</p>;
  if (!trait) return null;
  const limits = affinitiesInWords(trait, answer.affinities.map(({ faction }) => faction)).filter(isNew);
  const notWithOthers = trait.notWith.filter((other) => !isAmong(own.traits.map((one) => one.trait.ref), other));
  return (
    <>
      {limits.map((words) => (
        <p key={words}>{words}</p>
      ))}
      {notWithOthers.length > 0 && (
        <p>
          Exclusive with <Names things={notWithOthers} />
        </p>
      )}
    </>
  );
}
