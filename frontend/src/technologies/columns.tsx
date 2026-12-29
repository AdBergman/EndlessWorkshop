import type { ReactNode } from "react";
import { Emblem } from "@/game/Emblem";
import { whoHas } from "@/game/forWhom";
import { nameOfYield } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { NoFixedEra } from "@/game/NoFixedEra";
import type { OpenPlan } from "@/game/plan/usePlans";
import { OwnLines } from "@/game/technologies/OwnLines";
import { TechnologyName } from "@/game/technologies/TechnologyName";
import { Unlocks } from "@/game/technologies/Unlocks";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction, Ref } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import type { Column } from "@/parts/DataTable";
import { InMyPlan } from "./InMyPlan";
import { Needs } from "./Needs";
import { InScience } from "./InScience";
import { isSaver, whatHelps, type Question } from "./whatHelps";
import styles from "./columns.module.css";

/* The columns that Research and a plan have in common. */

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
export const unlocksColumn = <Row,>(of: (row: Row) => Technology | undefined, { units }: CellNeeds): Column<Row> => ({
  id: "unlocks",
  title: "Unlocks",
  className: styles.unlocks,
  wraps: 200,
  place: "text",
  cell: (row) => {
    const technology = of(row);
    return technology && <Unlocks technology={technology} units={units} />;
  },
});

/** What it does by itself. In a narrow table it stands under what it opens. */
export const givesColumn = <Row,>(of: (row: Row) => Technology | undefined, { faction }: CellNeeds): Column<Row> => ({
  id: "gives",
  title: "Effect",
  wraps: 190,
  leavesBelow: 900,
  foldsInto: "unlocks",
  place: "text",
  cell: (row) => {
    const technology = of(row);
    return technology && <OwnLines technology={technology} faction={faction} />;
  },
});

/** What helps with that, and in one column all the rest. */
function answerColumns(question: Question, { units, faction }: CellNeeds): Column<Technology>[] {
  return [
    {
      id: "helps",
      title: `${nameOfYield(question.kind)} effect`,
      className: styles.asked,
      wraps: 220,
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
  /** Undefined without a faction. */
  plan?: OpenPlan;
  /** The price of a technology: the lowest of all, or in an open Era that of the reader's next one. */
  priceOf: (technology: Technology) => number | undefined;
  isNextPrice: (technology: Technology) => boolean;
  /** What to know about these prices. */
  aboutPrices: string;
  /** Takes the sorting away. Undefined where there is none, and the rows stand under their Eras. */
  onByEra?: () => void;
}

export function technologyColumns(needs: ColumnNeeds): Column<Technology>[] {
  const { factions, faction, question, plan, priceOf, isNextPrice, aboutPrices, onByEra, onOpen } = needs;
  const itself = (technology: Technology) => technology;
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
    ...(question ? answerColumns(question, needs) : [unlocksColumn(itself, needs), givesColumn(itself, needs)]),
    {
      id: "price",
      title: "Price",
      hint: aboutPrices,
      numeric: true,
      lowestFirst: true,
      place: "top",
      sortValue: priceOf,
      cell: (technology) => <Price technology={technology} amount={priceOf(technology)} isNext={isNextPrice(technology)} />,
    },
    {
      id: "needs",
      title: "Requires",
      className: styles.needs,
      wraps: 130,
      leavesBelow: 860,
      place: "text",
      cell: (technology) => <Needs technology={technology} onOpen={onOpen} />,
    },
    ...only(plan !== undefined, {
      id: "plan",
      title: "Plan",
      className: styles.plan,
      place: "top",
      cell: (technology) => isFor(technology, plan!.faction) && <InMyPlan technology={technology} plan={plan!} />,
    }),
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
function Price({ technology, amount, isNext }: { technology: Technology; amount?: number; isNext: boolean }) {
  if (amount !== undefined) return <InScience amount={amount} before={isNext ? undefined : "from "} />;
  // What a quest gives finished costs nothing, and its column says that the quest gives it.
  return technology.priceList === undefined && !technology.era ? null : <span className="muted">Not known</span>;
}
