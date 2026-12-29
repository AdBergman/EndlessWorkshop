import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import { allOf, turns } from "@/game/words";
import { Filtered, type FilteredProps } from "@/parts/Filtered";
import { AboutReport } from "./AboutReport";
import { Choosing } from "./Choosing";
import type { EmpireName } from "./empires";
import type { LoadedReport } from "./loadedReport";
import { knownVersion } from "./readReport";
import { viewAt, views } from "./tabs";
import type { FileReading } from "./useReading";
import styles from "./ReportPage.module.css";

export interface FrameNeeds {
  loaded: LoadedReport;
  reading: FileReading;
  names: Map<number, EmpireName>;
}

/** Around every part of the report: its title line, what is wrong with the file, and at the foot what there is to know about it. */
export function ReportFrame({ loaded, reading, names, whole, children, ...rest }: FrameNeeds & Omit<FilteredProps, "tabs">) {
  const { params, addressWith } = useAddress();
  const [isChoosing, setChoosing] = useState(false);
  const isOpen = isChoosing || reading.problem !== undefined;
  const view = viewAt(params);
  const { version, missing } = loaded.report;
  return (
    <Filtered
      {...rest}
      tabs={{
        label: "Parts of the report",
        tabs: [
          { name: "Overview", address: addressWith({ view: null }), current: !view },
          ...views.map(({ id, name }) => ({ name, address: addressWith({ view: id }), current: view === id })),
        ],
      }}
      whole={
        <>
          <button
            className="link"
            aria-expanded={isOpen}
            onClick={() => {
              reading.forgetProblem();
              setChoosing(!isOpen);
            }}
          >
            Load another file
          </button>
          {whole}
        </>
      }
    >
      {isOpen && (
        <div className={styles.choosing}>
          <Choosing reading={reading} />
        </div>
      )}
      {version !== null && version !== knownVersion && (
        <p role="status" className={styles.notice}>
          This report is version {version}. This page knows {knownVersion}, so something may be missing.
        </p>
      )}
      {missing.length > 0 && (
        <p role="status" className={styles.notice}>
          Not in this report: {allOf(missing.length > 4 ? [...missing.slice(0, 3), `${missing.length - 3} more`] : missing)}.
        </p>
      )}
      {children}
      <AboutReport loaded={loaded} names={names} />
    </Filtered>
  );
}

/** Which game it was, as far as the file says it: "208 turns, Endless, Huge map, Normal speed". */
export function Match({ loaded: { fileName, report } }: { loaded: LoadedReport }) {
  const { lastTurn, difficulty, mapSize, speed, writtenAt, empires } = report;
  const game = [
    lastTurn !== null && turns(lastTurn),
    difficulty,
    mapSize && `${mapSize} map`,
    speed && `${speed} speed`,
    // Without the numbers of the empires there is nothing else to tell two reports apart.
    empires.length === 0 && (writtenAt ? `Game of ${writtenAt.toLocaleDateString("en-GB", { dateStyle: "long" })}` : fileName),
  ];
  return <p className={styles.match}>{game.filter(Boolean).join(", ")}</p>;
}
