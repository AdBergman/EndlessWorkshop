import type { ReactNode } from "react";
import type { CitiesAnswer } from "@/game/cityTypes";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import type { usePanel } from "@/parts/usePanel";
import { TechnologyInspector } from "./TechnologyInspector";

interface WithInspectorProps {
  panel: ReturnType<typeof usePanel<Technology>>;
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
      {panel.isOpen && (
        <Inspector
          label="Technology inspector"
          shownKey={shown?.ref.key ?? ""}
          covering={panel.covering}
          openButton={panel.openButton}
          onBack={panel.onBack}
          onClose={panel.onClose}
        >
          {shown && (
            <TechnologyInspector
              technology={shown}
              faction={rest.factions.find(({ key }) => key === faction?.key)}
              outsideFilters={outsideFilters}
              onOpen={({ key }) => panel.open(key)}
              {...rest}
            />
          )}
          {panel.isGone && <p>This technology is not in the current game data.</p>}
        </Inspector>
      )}
    </div>
  );
}
