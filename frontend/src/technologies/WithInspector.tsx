import type { ReactNode } from "react";
import type { CitiesAnswer } from "@/game/cityTypes";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import type { Panel } from "@/parts/usePanel";
import { TechnologyInspector } from "./TechnologyInspector";

interface WithInspectorProps {
  panel: Panel<Technology>;
  /** Of all factions. */
  technologies: Technology[];
  /** What the buildings do. Undefined while that is on the way, and when it could not be loaded. */
  cities?: CitiesAnswer;
  factions: MajorFaction[];
  faction?: Named;
  plan?: OpenPlan;
  /** What is shown does not stand in the table. */
  outsideFilters?: boolean;
  /** The table. */
  children: ReactNode;
}

/** A table of technologies with the details of one of them beside it. */
export function WithInspector({ panel, faction, outsideFilters = false, children, ...rest }: WithInspectorProps) {
  const { shown } = panel;
  return (
    <div className={`${styles.workspace} ${panel.isOpen ? styles.withPanel : ""}`}>
      {children}
      <Inspector kind="Technology" panel={panel}>
        {shown && (
          <TechnologyInspector
            technology={shown}
            faction={rest.factions.find(({ key }) => key === faction?.key)}
            outsideFilters={outsideFilters}
            onOpen={({ key }) => panel.open(key)}
            {...rest}
          />
        )}
        {panel.gone && <WithoutRow key={panel.gone} thing={panel.gone} />}
      </Inspector>
    </div>
  );
}
