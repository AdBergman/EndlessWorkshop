import type { ReactNode } from "react";
import { Emblem } from "@/game/Emblem";
import { whoHas } from "@/game/forWhom";
import { nameOfYield } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import { NoFixedEra } from "@/game/NoFixedEra";
import { OwnLines } from "@/game/technologies/OwnLines";
import { TechnologyName } from "@/game/technologies/TechnologyName";
import { Unlocks } from "@/game/technologies/Unlocks";
import { isStartingFor, questOf } from "@/game/technologies/words";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction, Ref } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import type { Column } from "@/parts/DataTable";
import { Needs } from "./Needs";
import { InScience } from "./InScience";
import { isSaver, whatHelps, type Question } from "./whatHelps";
import styles from "./columns.module.css";

interface NameNeeds {
  /** Undefined: technologies of all factions. */
  faction?: Named;
  onOpen: (technology: Named) => void;
}

interface CellNeeds {
  faction?: MajorFaction;
  /** For the pictures of the units. Undefined while they are on the way. */
  units?: UnitsAnswer;
}

/** What it opens. */
const unlocksColumn = ({ units }: CellNeeds): Column<Technology> => ({
  id: "unlocks",
  title: "Unlocks",
  className: styles.unlocks,
  wraps: 200,
  place: "text",
  cell: (technology) => <Unlocks technology={technology} units={units} />,
});

/** What it does by itself. In a narrow table it stands under what it opens. */
const givesColumn = ({ faction }: CellNeeds): Column<Technology> => ({
  id: "gives",
  title: "Effect",
  wraps: 190,
  // Beside the column with the factions there is less room.
  leavesBelow: faction ? 900 : 995,
  foldsInto: "unlocks",
  place: "text",
  cell: (technology) => <OwnLines technology={technology} faction={faction} />,
});

/** What helps with that, and in one column all the rest. */
function answerColumns(question: Question, { units, faction }: CellNeeds): Column<Technology>[] {
  return [
    {
      id: "helps",
      title: `${nameOfYield(question.kind)} effect`,
      className: styles.asked,
      wraps: 210,
      place: "text",
      cell: (technology) => whatHelps(technology, question).map(({ content }, index) => <div key={index}>{content}</div>),
    },
    {
      id: "also",
      title: "Other",
      wraps: 155,
      place: "text",
      cell: (technology) => {
        const said = whatHelps(technology, question).map(({ of }) => of);
        return (
          <>
            <Unlocks technology={technology} units={units} without={said} />
            <OwnLines technology={technology} faction={faction} without={said} />
          </>
        );
      },
    },
  ];
}

interface ColumnNeeds extends NameNeeds, CellNeeds {
  faction?: MajorFaction;
  factions: Ref[];
  /** What the reader is short of. */
  question?: Question;
  /** What to know about these prices. */
  aboutPrices: string;
  /** Takes the sorting away. Undefined where there is none, and the rows stand under their Eras. */
  onByEra?: () => void;
}

export function technologyColumns(needs: ColumnNeeds): Column<Technology>[] {
  const { factions, faction, question, aboutPrices, onByEra, onOpen } = needs;
  const isLast = (technology: Technology) => question !== undefined && isSaver(whatHelps(technology, question));
  return [
    {
      id: "name",
      title: "Technology",
      className: styles.name,
      wraps: 206,
      beside: onByEra && (
        <button className={`link ${styles.byEra}`} onClick={onByEra}>
          By Era
        </button>
      ),
      sortValue: ({ ref }) => ref.name,
      cell: (technology) => (
        <>
          <TechnologyName technology={technology} dot={faction !== undefined} onOpen={onOpen} />
          {/* It does not stand under the heading of its Era. */}
          {!onByEra && isLast(technology) && <small className={styles.under}>{eraInWords(technology)}</small>}
        </>
      ),
    },
    ...only(onByEra !== undefined, {
      id: "era",
      title: "Era",
      numeric: true,
      lowestFirst: true,
      place: "top",
      className: styles.era,
      sortValue: ({ era }) => era,
      cell: ({ era }) => era ?? <NoFixedEra />,
    }),
    ...only(!faction, {
      id: "faction",
      title: "Faction",
      wraps: 120,
      place: "text",
      sortValue: ({ onlyFor }) => whoHas(onlyFor, factions) || undefined,
      cell: ({ onlyFor }) => <ForWhom onlyFor={onlyFor} factions={factions} />,
    }),
    {
      id: "field",
      title: "Field",
      hint: "The part of the research screen that has it: Defense, Discovery, Economy or Society",
      leavesBelow: 1100,
      sortValue: ({ field }) => field,
      cell: ({ field }) => field,
    },
    ...(question ? answerColumns(question, needs) : [unlocksColumn(needs), givesColumn(needs)]),
    {
      id: "price",
      title: "Price",
      hint: aboutPrices,
      numeric: true,
      lowestFirst: true,
      place: "top",
      sortValue: ({ lowestPrice }) => lowestPrice,
      cell: (technology) =>
        faction && isStartingFor(technology, faction) ? <span className="muted">Known</span> : <Price technology={technology} />,
    },
    {
      id: "needs",
      title: "Requires",
      className: styles.needs,
      wraps: 130,
      leavesBelow: question && !faction ? 975 : 860,
      place: "text",
      cell: (technology) => <Needs technology={technology} onOpen={onOpen} />,
    },
  ];
}

const only = (isThere: boolean, column: Column<Technology>) => (isThere ? [column] : []);

const eraInWords = ({ era }: Technology) => (era ? `Era ${era}` : "From a quest");

function ForWhom({ onlyFor, factions }: { onlyFor: Ref[]; factions: Ref[] }): ReactNode {
  if (onlyFor.length === 0) return <span className={`muted ${styles.all}`}>All</span>;
  return (
    <>
      {onlyFor.length === 1 && <Emblem faction={onlyFor[0]} />}
      {whoHas(onlyFor, factions)}
    </>
  );
}

/** "from 24 [sign]": each technology makes the next one dearer. */
function Price({ technology }: { technology: Technology }) {
  if (technology.lowestPrice !== undefined) return <InScience amount={technology.lowestPrice} before="from " />;
  // What a quest gives finished costs nothing, and its column says that the quest gives it.
  return questOf(technology)?.isGiven ? null : <span className="muted">Not known</span>;
}
