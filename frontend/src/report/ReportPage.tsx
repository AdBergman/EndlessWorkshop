import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import { Answer, Loading } from "@/game/Answer";
import { useExtraOrFailure } from "@/game/load";
import type { InfoAnswer } from "@/game/types";
import art from "@/parts/art/codex.webp";
import smallArt from "@/parts/art/codex-small.webp";
import { Banner } from "@/parts/Banner";
import { Tabs } from "@/parts/Tabs";
import { Choosing } from "./Choosing";
import { nameEmpires } from "./empires";
import { useLoadedReport, type LoadedReport } from "./loadedReport";
import { oldTabs } from "./oldTabs";
import { Overview } from "./Overview";
import { ReportHead } from "./ReportHead";
import { useDrop, useReading, type FileReading } from "./useReading";
import { WithoutReport } from "./WithoutReport";
import styles from "./ReportPage.module.css";

/** The report that a mod writes at the end of a game. It is read here in the browser, and no word of it is sent. */
export default function ReportPage() {
  const loaded = useLoadedReport();
  const reading = useReading();
  const isOver = useDrop(reading.openFile);
  return (
    <main className={styles.main}>
      <div className="page">
        <Banner subject="Your match" title="Game report" art={art} smallArt={smallArt} />
        {!loaded && <WithoutReport reading={reading} />}
      </div>
      {loaded && <Opened key={reading.amount} loaded={loaded} reading={reading} />}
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
  // A moment, or the empires would change their names and their places.
  if (!answer && !hasFailed) {
    return (
      <div className={`page ${styles.content}`}>
        <Loading of="report" />
      </div>
    );
  }

  const names = nameEmpires(report.empires, answer?.majorFactions ?? [], you);
  const view = views.find(({ id }) => id === params.get("view"));
  const has = { technologies: report.hasTechnologies, "over-time": names.size > 0, cities: report.hasCities };
  const isOpen = isChoosing || reading.problem !== undefined;
  const Old = view && oldTabs[view.id];
  return (
    <>
      <div className={`page ${styles.content}`}>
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
          <div className={styles.choosing}>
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
        {!view && (names.size > 0 ? <Overview report={report} names={names} /> : <Missing words="This report has no numbers of the empires." />)}
        {view && !has[view.id] && <Missing words={view.missing} />}
        {view?.id === "technologies" && has.technologies && (
          <p className={styles.note}>"Open as a plan" puts the technologies into the address, not the rest of the report.</p>
        )}
      </div>
      {view && Old && has[view.id] && (
        <Answer key={view.id} of={view.name}>
          <Old report={report} />
        </Answer>
      )}
    </>
  );
}

function Missing({ words }: { words: string }) {
  return <p className={styles.missing}>{words} The other parts show what it has.</p>;
}
