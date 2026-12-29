import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer, Loading } from "@/game/Answer";
import { useExtraOrFailure } from "@/game/load";
import type { InfoAnswer, MajorFaction } from "@/game/types";
import { WithoutPreviews } from "@/game/WithoutPreviews";
import { countPlace } from "@/parts/thenToCount";
import { nameEmpires } from "./empires";
import { useLoadedReport, type LoadedReport } from "./loadedReport";
import { Overview } from "./Overview";
import { Match, ReportFrame } from "./ReportFrame";
import { viewAt, views } from "./tabs";
import { useDrop, useReading, type FileReading } from "./useReading";
import { WithoutReport } from "./WithoutReport";
import styles from "./ReportPage.module.css";

const Technologies = lazy(async () => ({ default: (await import("./Technologies")).Technologies }));
const Cities = lazy(async () => ({ default: (await import("./Cities")).Cities }));

/** The report that a mod writes at the end of a game. It is read here in the browser, and no word of it is sent. */
export default function ReportPage() {
  const loaded = useLoadedReport();
  const reading = useReading();
  const isOver = useDrop(reading.openFile);
  return (
    <main className="page">
      <input
        ref={reading.field}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={({ target }) => {
          const file = target.files?.[0];
          if (file) reading.openFile(file);
          // Or the same file could not be chosen again.
          target.value = "";
        }}
      />
      {loaded ? (
        <WithoutPreviews value={true}>
          <Opened key={reading.amount} loaded={loaded} reading={reading} />
        </WithoutPreviews>
      ) : reading.isExampleMissing ? (
        <WithoutReport reading={reading} />
      ) : (
        <OnItsWay reading={reading} />
      )}
      {isOver && <p className={styles.over}>Drop the file to open it</p>}
    </main>
  );
}

/** The example, before it is there. A file can be chosen already. */
const OnItsWay = ({ reading }: { reading: FileReading }) => (
  <ReportFrame reading={reading} names={new Map()} title="">
    <Loading of="the example" />
  </ReportFrame>
);

function Opened({ loaded, reading }: { loaded: LoadedReport; reading: FileReading }) {
  const { answer, hasFailed } = useExtraOrFailure<InfoAnswer>("/info");
  useForgetStep(reading.amount > 0);
  // A moment, or the empires would change their names and their places.
  if (!answer && !hasFailed) return loaded.isExample ? <OnItsWay reading={reading} /> : <Loading of="report" />;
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
      <ReportFrame {...frame} title="Summary" inLine={view === "overview" && <Match loaded={loaded} />}>
        <p className={styles.missing}>{missingWords[view]} The other parts show what it has.</p>
      </ReportFrame>
    );
  }
  if (view === "overview") return <Overview {...shared} />;
  const { name } = views.find(({ id }) => id === view)!;
  const Part = view === "cities" ? Cities : Technologies;
  return (
    <Answer of={name} title={name}>
      <Suspense
        fallback={
          <ReportFrame {...frame} title={name}>
            <Loading of={name} />
          </ReportFrame>
        }
      >
        <Part {...shared} />
      </Suspense>
    </Answer>
  );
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
