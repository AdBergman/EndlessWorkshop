import { FactionDot } from "@/game/FactionDot";
import { forWhom } from "@/game/forWhom";
import { isFor } from "@/game/isFor";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction, Ref } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import type { Column } from "@/parts/DataTable";
import { Conditions } from "./Conditions";
import { Dotted } from "./Dotted";
import { OpensAndGives } from "./OpensAndGives";
import { PlanButton } from "./PlanButton";
import { isSaver, whatHelps, type Question } from "./whatHelps";
import styles from "./columns.module.css";

interface ColumnNeeds {
  factions: Ref[];
  /** Undefined: technologies of all factions. */
  faction?: MajorFaction;
  /** What the reader is short of. */
  question?: Question;
  /** Undefined without a faction. */
  plan?: OpenPlan;
  /** What the Era of a technology costs at least, when it is not the same. */
  usualPrices: Map<number, number | undefined>;
  onOpen: (technology: Named) => void;
}

export function technologyColumns({ factions, faction, question, plan, usualPrices, onOpen }: ColumnNeeds): Column<Technology>[] {
  const forFaction: Column<Technology> = {
    id: "faction",
    title: "Faction",
    wraps: 110,
    place: "text",
    cell: ({ onlyFor }) => {
      if (onlyFor.length === 0) return <span className={`muted ${styles.all}`}>All</span>;
      if (onlyFor.length > 1) return <span className="muted">{capitalized(forWhom(onlyFor, factions))}</span>;
      return (
        <>
          <FactionDot faction={onlyFor[0]} />
          {onlyFor[0].name}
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
            <NameAndDot thing={technology} dot={faction !== undefined} onOpen={onOpen} />
            <Conditions
              technology={technology}
              usualPrice={usualPrices.get(technology.era ?? 0)}
              saysEra={question && isSaver(whatHelps(technology, question))}
            />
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
      cell: (technology) => {
        const help = question ? whatHelps(technology, question) : [];
        return (
          <div className={plan && styles.besideButton}>
            {help.length > 0 && (
              <div className={styles.help}>
                <Dotted parts={help.map(({ content }) => content)} />
              </div>
            )}
            <div className={styles.gives}>
              <OpensAndGives technology={technology} faction={faction} without={help.map(({ of }) => of)} />
            </div>
          </div>
        );
      },
    },
  ];
}
