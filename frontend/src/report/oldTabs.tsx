import { lazy, useLayoutEffect, type ComponentType } from "react";
import { useEndGameReportStore } from "@/stores/endGameReportStore";
import type { Report } from "./readReport";

/** The tab that is not rebuilt yet, in the look that it had. It reads the report from the store of the old page. */
export const OldOverTime = old(() => import("@/components/GameSummary/views/EmpireStatsView"));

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
