import { lazy, useLayoutEffect, type ComponentType } from "react";
import { useEndGameReportStore } from "@/stores/endGameReportStore";
import type { Report } from "./readReport";

/** The three tabs that are not rebuilt yet, in the look that they had. They read the report from the store of the old page. */
export const oldTabs = {
  technologies: old(() => import("@/components/GameSummary/views/TechProgressView")),
  "over-time": old(() => import("@/components/GameSummary/views/EmpireStatsView")),
  cities: old(() => import("@/components/GameSummary/views/CityBreakdownView")),
};

function old(code: () => Promise<{ default: ComponentType }>) {
  return lazy(async () => {
    const [{ default: View }, { default: OldPage }] = await Promise.all([code(), import("@/app/OldPage")]);
    return {
      default: function OldTab({ report }: { report: Report }) {
        const { setOk } = useEndGameReportStore.getState();
        useLayoutEffect(() => setOk({ rawJsonText: "", report: report.forOldTabs }), [setOk, report]);
        return (
          <OldPage>
            <div className="gs-page gs-page--wide" style={{ marginBlock: 12 }}>
              <View />
            </div>
          </OldPage>
        );
      },
    };
  });
}
