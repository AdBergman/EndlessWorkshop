import { useState, type ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import type { CitiesAnswer } from "@/game/cityTypes";
import type { Named } from "@/game/named";
import type { Step } from "@/game/plan/plan";
import type { Plans } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { phone, useMedia } from "@/parts/useMedia";
import { OpenedTable } from "./OpenedTable";
import { PlanHead } from "./PlanHead";
import { readList } from "./planLists";
import { PlanTable } from "./PlanTable";
import { PlanTabs } from "./PlanTabs";
import styles from "./PlanView.module.css";

interface PlanViewProps {
  plans: Plans;
  /** Undefined while they are on the way, and when they could not be loaded. */
  cities?: CitiesAnswer;
  /** All that can have a plan. */
  factions: MajorFaction[];
  onFaction: (key: string) => void;
  openKey?: string;
  onOpen: (technology: Named) => void;
  /** Puts the table beside the inspector. */
  layout: (table: ReactNode) => ReactNode;
}

/** The order in which a faction shall research, with what it costs and what is wrong with it, and what it opens. */
export function PlanView({ plans, cities, factions, onFaction, openKey, onOpen, layout }: PlanViewProps) {
  const onPhone = useMedia(phone);
  const [isChanging, setChanging] = useState(false);
  const list = readList(useAddress().params);
  const { open } = plans;
  return (
    <>
      <PlanHead plans={plans} factions={factions} onFaction={onFaction} />
      {open && <PlanTabs plan={open} list={list} />}
      {open && open.steps.length > 0 && list === "order" && (
        <div className={styles.tools}>
          {onPhone && (
            <button aria-pressed={isChanging} onClick={() => setChanging(!isChanging)}>
              Change order
            </button>
          )}
          <button onClick={open.makeCheapest}>Cheapest order</button>
          <button onClick={open.sortByEra}>Sort by Era</button>
          <Discounts steps={open.steps} />
        </div>
      )}
      {open &&
        layout(
          list === "order" ? (
            <PlanTable
              key={open.plan.id}
              name={open.plan.name}
              plan={open}
              factions={factions}
              open={open}
              openKey={openKey}
              onOpen={onOpen}
              isChanging={isChanging}
            />
          ) : (
            <OpenedTable list={list} plan={open} cities={cities} factions={factions} openKey={openKey} onOpen={onOpen} />
          ),
        )}
    </>
  );
}

/** What makes research cheaper: a technology by its own line, and a building that another one opens. */
const discounts = ["Technology_Science_00", "DistrictImprovement_Science_07"];

/** The prices of the plan are those of the lists, so a discount that is planned is named and not calculated. */
export function Discounts({ steps }: { steps: Step[] }) {
  const names = steps
    .flatMap(({ technology }) => (technology ? [technology.ref, ...technology.unlocks.flatMap((unlock) => unlock.thing ?? [])] : []))
    .flatMap(({ key, name }) => (discounts.includes(key) ? name : []));
  if (names.length === 0) return null;
  return (
    <small>
      {names.join(" and ")} {names.length > 1 ? "make" : "makes"} research cheaper. These prices do not count that.
    </small>
  );
}
