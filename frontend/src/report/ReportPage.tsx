import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer, Loading } from "@/game/Answer";
import { useExtraOrFailure } from "@/game/load";
import type { InfoAnswer } from "@/game/types";
import { WithoutPreviews } from "@/game/WithoutPreviews";
import art from "@/parts/art/codex.webp";
import smallArt from "@/parts/art/codex-small.webp";
import { Banner } from "@/parts/Banner";
import tablePage from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { Choosing } from "./Choosing";
import { Cities } from "./Cities";
import { nameEmpires } from "./empires";
import { useLoadedReport, type LoadedReport } from "./loadedReport";
import { OldOverTime } from "./oldTabs";
import { Overview } from "./Overview";
import { ReportHead } from "./ReportHead";
import { Technologies } from "./Technologies";
import { useDrop, useReading, type FileReading } from "./useReading";
import { WithoutReport } from "./WithoutReport";
import styles from "./ReportPage.module.css";

/** The report that a mod writes at the end of a game. It is read here in the browser, and no word of it is sent. */
export default function ReportPage() {
  const loaded = useLoadedReport();
  const reading = useReading();
  const isOver = useDrop(reading.openFile);
  const { params } = useAddress();
  const isTable = loaded && ["technologies", "cities"].includes(params.get("view") ?? "");
  return (
    <main className={`${styles.main} ${isTable ? tablePage.page : ""}`}>
      <div className="page">
        <Banner subject="Your match" title="Game report" art={art} smallArt={smallArt} />
        {!loaded && <WithoutReport reading={reading} />}
      </div>
      {loaded && (
        <WithoutPreviews value={true}>
          <Opened key={reading.amount} loaded={loaded} reading={reading} />
        </WithoutPreviews>
      )}
      {isOver && (
        <p className={`page ${styles.over}`}>
          <strong>Drop the file to open it</strong>
        </p>
      )}
    </main>
  );
}

/** The tabs beside the first one, as they stand in the address. */
const views = [
  { id: "technologies", name: "Technologies", missing: "This report has no technologies." },
  { id: "over-time", name: "Over time", missing: "This report has no numbers of the empires." },
  {
    id: "cities",
    name: "Cities",
    missing: "This report has no Cities. The mod leaves them out when no empire has one, or when it could not read them.",
  },
] as const;

function Opened({ loaded, reading }: { loaded: LoadedReport; reading: FileReading }) {
  const { report, you } = loaded;
  const { params, addressWith } = useAddress();
  const [isChoosing, setChoosing] = useState(false);
  const { answer, hasFailed } = useExtraOrFailure<InfoAnswer>("/info");
  useForgetStep(reading.amount > 0);
  // A moment, or the empires would change their names and their places.
  if (!answer && !hasFailed) {
    return (
      <div className={`page ${styles.content}`}>
        <Loading of="report" />
      </div>
    );
  }

  const factions = answer?.majorFactions ?? [];
  const names = nameEmpires(report, factions, you);
  const hasNumbers = report.empires.length > 0;
  const view = views.find(({ id }) => id === params.get("view"));
  const has = { technologies: report.researched.length > 0, "over-time": hasNumbers, cities: report.cities.length > 0 };
  const isTable = view && view.id !== "over-time" && has[view.id];
  const shared = { report, names, you, factions };
  const isOpen = isChoosing || reading.problem !== undefined;
  return (
    <>
      <div className={`page ${styles.content} ${isTable ? tablePage.content : ""}`}>
        <ReportHead
          loaded={loaded}
          names={names}
          isNew={reading.amount > 0}
          isChoosing={isOpen}
          onChoose={() => {
            reading.forgetProblem();
            setChoosing(!isOpen);
          }}
        />
        {isOpen && (
          // "fold": a page that is as high as the window makes room for it.
          <div className={`fold ${styles.choosing}`}>
            <Choosing reading={reading} />
          </div>
        )}
        <Tabs
          label="Parts of the report"
          tabs={[
            { name: "Overview", address: addressWith({ view: null }), current: !view },
            ...views.map(({ id, name }) => ({ name, address: addressWith({ view: id }), current: view?.id === id })),
          ]}
        />
        {!view && (hasNumbers ? <Overview report={report} names={names} /> : <Missing words="This report has no numbers of the empires." />)}
        {view && !has[view.id] && <Missing words={view.missing} />}
        {view?.id === "technologies" && has.technologies && <Technologies {...shared} />}
        {view?.id === "cities" && has.cities && <Cities {...shared} />}
      </div>
      {view?.id === "over-time" && hasNumbers && (
        <Answer of="numbers">
          <OldOverTime report={report} />
        </Answer>
      )}
    </>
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

function Missing({ words }: { words: string }) {
  return <p className={styles.missing}>{words} The other parts show what it has.</p>;
}
