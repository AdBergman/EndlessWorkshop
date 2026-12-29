import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Loading } from "@/game/Answer";
import { useExtraOrFailure } from "@/game/load";
import type { InfoAnswer, MajorFaction } from "@/game/types";
import { WithoutPreviews } from "@/game/WithoutPreviews";
import { countPlace } from "@/parts/thenToCount";
import { Cities } from "./Cities";
import { nameEmpires } from "./empires";
import { useLoadedReport, type LoadedReport } from "./loadedReport";
import { Overview } from "./Overview";
import { Match, ReportFrame } from "./ReportFrame";
import { viewAt } from "./tabs";
import { Technologies } from "./Technologies";
import { useDrop, useReading, type FileReading } from "./useReading";
import { WithoutReport } from "./WithoutReport";
import styles from "./ReportPage.module.css";

/** The report that a mod writes at the end of a game. It is read here in the browser, and no word of it is sent. */
export default function ReportPage() {
  const loaded = useLoadedReport();
  const reading = useReading();
  const isOver = useDrop(reading.openFile);
  return (
    <main className="page">
      {loaded ? (
        <WithoutPreviews value={true}>
          <Opened key={reading.amount} loaded={loaded} reading={reading} />
        </WithoutPreviews>
      ) : (
        <WithoutReport reading={reading} />
      )}
      {isOver && <p className={styles.over}>Drop the file to open it</p>}
    </main>
  );
}

function Opened({ loaded, reading }: { loaded: LoadedReport; reading: FileReading }) {
  const { answer, hasFailed } = useExtraOrFailure<InfoAnswer>("/info");
  useForgetStep(reading.amount > 0);
  // A moment, or the empires would change their names and their places.
  if (!answer && !hasFailed) return <Loading of="report" />;
  return <Report loaded={loaded} reading={reading} factions={answer?.majorFactions ?? []} />;
}

/** What each part needs of the file, and what the page says without it. */
const missingWords = {
  overview: "This report has no numbers of the empires.",
  technologies: "This report has no technologies.",
  cities: "This report has no Cities. The mod leaves them out when no empire has one, or when it could not read them.",
};

function Report({ loaded, reading, factions }: { loaded: LoadedReport; reading: FileReading; factions: MajorFaction[] }) {
  const { report, you } = loaded;
  const view = viewAt(useAddress().params) ?? "overview";
  const isNew = reading.amount > 0;
  // Somebody has just opened it, and goes on at its title.
  useLayoutEffect(() => {
    if (isNew) document.getElementById(countPlace.id)?.focus({ preventScroll: true });
  }, [isNew]);

  const names = nameEmpires(report, factions, you);
  const has = { overview: report.empires.length > 0, technologies: report.researched.length > 0, cities: report.cities.length > 0 };
  const frame = { loaded, reading, names };
  const shared = { report, names, you, factions, frame };
  if (!has[view]) {
    return (
      <ReportFrame {...frame} title="Game report" inLine={view === "overview" && <Match loaded={loaded} />}>
        <p className={styles.missing}>{missingWords[view]} The other parts show what it has.</p>
      </ReportFrame>
    );
  }
  if (view === "technologies") return <Technologies {...shared} />;
  if (view === "cities") return <Cities {...shared} />;
  return <Overview {...shared} />;
}

/** What was open, chosen or typed belongs to the report before. */
function useForgetStep(isNew: boolean) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const here = useRef(pathname + search);
  useEffect(() => {
    if (isNew) navigate(here.current, { replace: true, state: null });
  }, [isNew, navigate]);
}
