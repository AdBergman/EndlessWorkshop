import { useState, type ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import type { CitiesAnswer } from "@/game/cityTypes";
import { Emblem } from "@/game/Emblem";
import { MyGameButton } from "@/game/MyGameButton";
import type { Named } from "@/game/named";
import { planOf, type Plan } from "@/game/plan/keptPlans";
import type { Plans } from "@/game/plan/usePlans";
import type { TechnologyDetailsProps } from "@/game/technologies/TechnologyDetails";
import type { MajorFaction } from "@/game/types";
import type { Tab } from "@/parts/Tabs";
import { phone, useMedia } from "@/parts/useMedia";
import { CopyLink } from "./CopyLink";
import { MyPlans, PlanList } from "./MyPlans";
import list from "./MyPlans.module.css";
import { OpenedTable } from "./OpenedTable";
import { PlanFrame } from "./PlanFrame";
import { readList } from "./planLists";
import { PlanTable } from "./PlanTable";
import styles from "./PlanView.module.css";

interface PlanViewProps {
  plans: Plans;
  /** Undefined while they are on the way, and when they could not be loaded. */
  cities?: CitiesAnswer;
  /** All that can have a plan. */
  factions: MajorFaction[];
  tabs: { label: string; tabs: Tab[] };
  /** What could not be loaded. */
  notice: ReactNode;
  onFaction: (key: string) => void;
  /** To the list, where everything has a button that adds it. */
  onBegin: (key: string) => void;
  openKey?: string;
  onOpen: (technology: Named) => void;
  /** The details of the open row, without what it has said. */
  opened: (said: TechnologyDetailsProps["said"]) => ReactNode;
}

/** The order in which a faction shall research, with what it costs and what is wrong with it, and what it opens. */
export function PlanView({ plans, cities, factions, tabs, notice, onFaction, onBegin, openKey, opened, onOpen }: PlanViewProps) {
  const onPhone = useMedia(phone);
  const [isChanging, setChanging] = useState(false);
  const shown = readList(useAddress().params);
  const { open } = plans;
  const choose = (plan: Plan) => {
    plans.choose(plan);
    onFaction(plan.faction.key);
  };
  if (!open) {
    return (
      <PlanFrame title="Plan" tabs={tabs} list="order" factions={factions}>
        <div className={styles.begin}>
          {plans.plans.length > 0 && (
            <section>
              <h2>My plans</h2>
              <PlanList plans={plans.plans} onChoose={choose} />
            </section>
          )}
          {factions.length > 0 && (
            <section>
              <h2>Choose a faction to plan</h2>
              <ul className={list.list}>
                {factions.map((faction) => (
                  <li key={faction.key}>
                    <button onClick={() => (planOf(plans.plans, faction)?.technologies.length ? onFaction : onBegin)(faction.key)}>
                      <span>
                        <Emblem faction={faction} />
                      </span>
                      {faction.name}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </PlanFrame>
    );
  }
  return (
    <PlanFrame
      title={open.plan.name}
      tabs={tabs}
      plan={open}
      list={shown}
      factions={factions}
      actions={
        <>
          <MyPlans plans={plans} open={open} onFaction={onFaction} />
          <MyGameButton />
        </>
      }
      link={<CopyLink plan={open.plan} />}
      tools={
        onPhone &&
        shown === "order" &&
        open.steps.length > 0 && (
          <button aria-pressed={isChanging} onClick={() => setChanging(!isChanging)}>
            Change order
          </button>
        )
      }
    >
      {notice}
      {shown === "order" ? (
        <PlanTable
          key={open.plan.id}
          name={open.plan.name}
          plan={open}
          factions={factions}
          open={open}
          openKey={openKey}
          opened={opened}
          onOpen={onOpen}
          isChanging={isChanging}
        />
      ) : (
        <OpenedTable list={shown} plan={open} cities={cities} factions={factions} openKey={openKey} opened={opened} onOpen={onOpen} />
      )}
    </PlanFrame>
  );
}
