import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { discountsOf, opensEras, type WorkedOut } from "@/game/plan/plan";
import { totalInWords } from "@/game/plan/planWords";
import type { MajorFaction } from "@/game/types";
import { allOf } from "@/game/words";
import { Notes } from "@/parts/HowItWorks";
import { TakeAlong } from "@/parts/TakeAlong";
import type { Tab } from "@/parts/Tabs";
import { countPlace } from "@/parts/thenToCount";
import { TitleLine } from "@/parts/TitleLine";
import { DownloadCsv } from "./DownloadCsv";
import { EraLink } from "./EraLink";
import { placeInPlan } from "./eraPlace";
import { HowResearchWorks } from "./HowResearchWorks";
import styles from "./PlanFrame.module.css";
import { PlanBeginning } from "./PlanBeginning";
import { openedBy, planLists, tableOf, toList, type PlanList } from "./planLists";
import { plannedRows } from "./taken";

interface PlanFrameProps {
  title: string;
  tabs: { label: string; tabs: Tab[] };
  /** Undefined without a faction: then nothing can be worked out. */
  plan?: WorkedOut;
  list: PlanList;
  factions: MajorFaction[];
  /** Changes with how many technologies known the plan begins. Undefined for one that is only to be read. */
  onBegin?: (known: number) => void;
  /** After the title: what belongs to this plan. */
  actions?: ReactNode;
  /** After them, for what it says needs a line of its own under all this. */
  link?: ReactNode;
  /** At the end of the line with the sum. */
  tools?: ReactNode;
  /** More to read behind the sum. */
  about?: ReactNode;
  /** Paragraphs under the table. */
  notes?: ReactNode;
  children: ReactNode;
}

/** Around the table of a plan: its name, what it costs, the ways to what it opens, and what to know about it. */
export function PlanFrame({ title, tabs, plan, list, factions, onBegin, actions, link, tools, about, notes, children }: PlanFrameProps) {
  const cheaper = plan ? discountsOf(plan.steps) : [];
  const hasPrices = plan !== undefined && plan.steps.length > 0;
  // Nothing but zeros could be said of an empty order. The lists hold what the faction begins with.
  const shown = hasPrices || list !== "order" ? plan : undefined;
  return (
    <>
      <TitleLine title={title} tabs={tabs}>
        {actions}
        {link}
        {shown && (
          <div className={styles.whole}>
            <TakeAlong
              table={tableOf(list, title)}
              rows={list === "order" ? () => plannedRows(shown) : undefined}
              saving={<DownloadCsv plan={shown} factions={factions} />}
            />
          </div>
        )}
      </TitleLine>
      <div className={styles.page}>
        <div className={styles.line}>
          {shown && <Lists plan={shown} list={list} />}
          {shown && (
            <strong {...countPlace} className={styles.total}>
              {totalInWords(shown.total)}
            </strong>
          )}
          {shown && <PlanBeginning plan={shown} onChange={onBegin} />}
          {shown && list === "order" && <Eras plan={shown} />}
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

/** "Era 2 after 296": when each Era begins, and the way there. */
function Eras({ plan }: { plan: WorkedOut }) {
  const eras = opensEras(plan);
  if (eras.length === 0) return null;
  return (
    <nav aria-label="Eras of the plan" className={styles.eras}>
      {eras.map(({ era, science }) => (
        <EraLink key={era} place={placeInPlan(era)}>
          Era {era} <span className="muted">after {science.toLocaleString("en")}</span>
        </EraLink>
      ))}
    </nav>
  );
}
