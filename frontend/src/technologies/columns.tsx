import { FactionDot } from "@/game/FactionDot";
import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { OpensAndGives } from "./OpensAndGives";
import { PlanButton } from "./PlanButton";
import { forWhom, isFor } from "./technologyList";
import type { OpenPlan } from "./usePlans";
import { science } from "./words";
import styles from "./columns.module.css";

interface ColumnNeeds {
  factions: Ref[];
  /** Undefined: technologies of all factions. */
  faction?: Named;
  /** Undefined without a faction. */
  plan?: OpenPlan;
  /** What the Era of a technology costs at least, when it is not the same. */
  usualPrices: Map<number, number | undefined>;
  onOpen: (technology: Named) => void;
}

export function technologyColumns({ factions, faction, plan, usualPrices, onOpen }: ColumnNeeds): Column<Technology>[] {
  const forFaction: Column<Technology> = {
    id: "faction",
    title: "Faction",
    wraps: 110,
    place: "text",
    cell: (technology) => {
      const words = forWhom(technology, factions);
      if (technology.onlyFor.length === 0) return <span className={`muted ${styles.all}`}>{words}</span>;
      if (technology.onlyFor.length > 1) return <span className="muted">{words}</span>;
      return (
        <>
          <FactionDot faction={technology.onlyFor[0]} />
          {words}
        </>
      );
    },
  };
  return [
    {
      id: "name",
      title: "Technology",
      cell: (technology) => (
        <div className={styles.first}>
          {plan && (isFor(technology, plan.faction) ? <PlanButton technology={technology} plan={plan} /> : <i className={styles.noButton} />)}
          <div>
            <NameAndDot technology={technology} dot={faction !== undefined} onOpen={onOpen} />
            <Conditions technology={technology} usualPrice={usualPrices.get(technology.era ?? 0)} />
          </div>
        </div>
      ),
    },
    ...(faction ? [] : [forFaction]),
    { id: "field", title: "Field", place: "top", cell: (technology) => technology.field },
    {
      id: "gives",
      title: "Opens and gives",
      wraps: 240,
      place: "text",
      cell: (technology) => (
        <div className={plan && styles.besideButton}>
          <div className={styles.gives}>
            <OpensAndGives technology={technology} />
          </div>
        </div>
      ),
    },
  ];
}

interface NameAndDotProps {
  technology: Technology;
  /** Shows the colour of a faction that alone has it. */
  dot: boolean;
  onOpen: (technology: Named) => void;
}

export function NameAndDot({ technology, dot, onOpen }: NameAndDotProps) {
  const only = dot && technology.onlyFor.length === 1 ? technology.onlyFor[0] : undefined;
  return (
    <span className={styles.name}>
      <button id={`name-${technology.ref.key}`} data-opens onClick={() => onOpen(technology.ref)}>{technology.ref.name}</button>
      {only && (
        <span role="img" aria-label={`Only ${only.name}`} title={`Only ${only.name}`}>
          <FactionDot faction={only} />
        </span>
      )}
    </span>
  );
}

/** What stands in the way of a technology, seen without opening it. */
function Conditions({ technology, usualPrice }: { technology: Technology; usualPrice: number | undefined }) {
  const { era, requires, excludes, lowestPrice } = technology;
  const names = (some: Ref[]) => some.map((other) => other.name).join(", ");
  return (
    <>
      {requires.length > 0 && <small className={styles.condition}>Prerequisite: {names(requires)}</small>}
      {excludes.length > 0 && <small className={styles.condition}>Exclusive with {names(excludes)}</small>}
      {era && lowestPrice === undefined && <small className={styles.condition}>Price not known</small>}
      {lowestPrice !== undefined && lowestPrice !== usualPrice && (
        <small className={styles.condition}>From {science(lowestPrice)}</small>
      )}
    </>
  );
}
