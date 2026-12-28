import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { discountsOf, type WorkedOut } from "@/game/plan/plan";
import { totalInWords } from "@/game/plan/planWords";
import type { MajorFaction } from "@/game/types";
import { allOf } from "@/game/words";
import { Notes } from "@/parts/HowItWorks";
import { TakeAlong } from "@/parts/TakeAlong";
import type { Tab } from "@/parts/Tabs";
import { countPlace } from "@/parts/thenToCount";
import { TitleLine } from "@/parts/TitleLine";
import { DownloadCsv } from "./DownloadCsv";
import { HowResearchWorks } from "./HowResearchWorks";
import styles from "./PlanFrame.module.css";
import { openedBy, planLists, tableOf, toList, type PlanList } from "./planLists";
import { plannedRows } from "./taken";

interface PlanFrameProps {
  title: string;
  tabs: { label: string; tabs: Tab[] };
  /** Undefined without a faction: then nothing can be worked out. */
  plan?: WorkedOut;
  list: PlanList;
  factions: MajorFaction[];
  /** After the title: what belongs to this plan. */
  actions?: ReactNode;
  /** After them, for what it says needs a line of its own under all this. */
  link?: ReactNode;
  /** At the end of the line with the sum: what changes the whole order. */
  tools?: ReactNode;
  /** More to read behind the sum. */
  about?: ReactNode;
  /** Paragraphs under the table. */
  notes?: ReactNode;
  children: ReactNode;
}

/** Around the table of a plan: its name, what it costs, the ways to what it opens, and what to know about it. */
export function PlanFrame({ title, tabs, plan, list, factions, actions, link, tools, about, notes, children }: PlanFrameProps) {
  const cheaper = plan ? discountsOf(plan.steps) : [];
  const hasPrices = plan !== undefined && plan.steps.length > 0;
  return (
    <>
      <TitleLine title={title} tabs={tabs}>
        {actions}
        {link}
        {plan && (
          <div className={styles.whole}>
            <TakeAlong
              table={tableOf(list, title)}
              rows={list === "order" ? () => plannedRows(plan) : undefined}
              saving={<DownloadCsv plan={plan} factions={factions} />}
            />
          </div>
        )}
      </TitleLine>
      <div className={styles.page}>
        <div className={styles.line}>
          {plan && <Lists plan={plan} list={list} />}
          {plan && <span {...countPlace}>{totalInWords(plan.total)}</span>}
          {about}
          {tools && <div className={styles.whole}>{tools}</div>}
        </div>
        {children}
        {(notes || hasPrices) && (
          <Notes>
            {notes}
            {cheaper.length > 0 && (
              <p>
                {allOf(cheaper)} {cheaper.length > 1 ? "make" : "makes"} research cheaper. These prices do not count that.
              </p>
            )}
            {hasPrices && <p>List prices, at Normal speed, before discounts.</p>}
          </Notes>
        )}
        <HowResearchWorks />
      </div>
    </>
  );
}

const names: Record<PlanList, [one: string, many: string]> = {
  order: ["technology", "technologies"],
  improvements: ["improvement", "improvements"],
  districts: ["District", "Districts"],
  units: ["unit", "units"],
};

/** The order of a plan, and the lists of what it opens. */
function Lists({ plan, list }: { plan: WorkedOut; list: PlanList }) {
  const { addressWith } = useAddress();
  return (
    <nav aria-label="Lists of the plan">
      {planLists.map((one) => {
        const amount = one === "order" ? plan.total.technologies : openedBy(plan, one).length;
        return (
          <Link key={one} to={addressWith(toList(one))} aria-current={one === list ? "page" : undefined}>
            {amount} {names[one][amount === 1 ? 0 : 1]}
          </Link>
        );
      })}
    </nav>
  );
}
