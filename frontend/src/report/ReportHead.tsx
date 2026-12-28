import { useLayoutEffect, useRef } from "react";
import { NotKnown } from "@/game/NotKnown";
import { allOf, turns } from "@/game/words";
import { Fold, Part } from "@/parts/HowItWorks";
import { Choice } from "@/parts/Toolbar";
import { StaysHere } from "./Choosing";
import { inWords, type EmpireName } from "./empires";
import { setLoadedReport, type LoadedReport } from "./loadedReport";
import { knownVersion } from "./readReport";
import styles from "./ReportPage.module.css";

interface ReportHeadProps {
  loaded: LoadedReport;
  names: Map<number, EmpireName>;
  /** Somebody has just opened it, and goes on here. */
  isNew: boolean;
  isChoosing: boolean;
  onChoose: () => void;
}

/** Which game it is, in one line, and behind a fold what there is to know about the file. */
export function ReportHead({ loaded, names, isNew, isChoosing, onChoose }: ReportHeadProps) {
  const { fileName, report, you } = loaded;
  const { version, writtenAt, gameId, difficulty, mapSize, speed, lastTurn, missing } = report;
  const line = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (isNew) line.current?.focus({ preventScroll: true });
  }, [isNew]);
  const mine = names.get(you);
  const game = [
    lastTurn !== null && turns(lastTurn),
    difficulty,
    mapSize && `${mapSize} map`,
    speed && `${speed} speed`,
    // Without the numbers of the empires there is nothing else to tell two reports apart.
    report.empires.length === 0 && (writtenAt ? `Game of ${writtenAt.toLocaleDateString("en-GB", { dateStyle: "long" })}` : fileName),
  ].filter(Boolean);
  return (
    <>
      <div className={styles.head}>
        <p ref={line} tabIndex={-1} className={styles.game}>
          {mine && <strong>{inWords(mine)}</strong>}
          {mine && game.length > 0 && " · "}
          {game.join(" · ")}
        </p>
        <Fold title="About this report">
          <Part title="The file">
            <dl>
              <dt>Name</dt>
              <dd>{fileName}</dd>
              <dt>Written</dt>
              <dd>{writtenAt?.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }) ?? <NotKnown />}</dd>
              <dt>Version</dt>
              <dd>{version ?? <NotKnown />}</dd>
              <dt>Game</dt>
              <dd>{gameId ?? <NotKnown />}</dd>
              {missing.length > 0 && (
                <>
                  <dt>Missing</dt>
                  <dd>{missing.join(", ")}</dd>
                </>
              )}
            </dl>
          </Part>
          {names.size > 0 && (
            <Part title="Who you are">
              <p>The mod takes the host of the game for "you". If you were a guest, say whom you played.</p>
              <p className={styles.played}>
                You played{" "}
                <Choice
                  label="You played"
                  all={mine ? undefined : "Nobody of these"}
                  options={[...names].map(([index, name]) => ({ value: `${index}`, name: inWords(name) }))}
                  value={mine ? `${you}` : ""}
                  onChange={(index) => setLoadedReport({ ...loaded, you: Number(index) })}
                />
              </p>
            </Part>
          )}
          <Part title="Where it is">
            <StaysHere />
            <p>It is gone when you close this window.</p>
          </Part>
        </Fold>
        <button className={styles.another} aria-expanded={isChoosing} onClick={onChoose}>
          Load another file
        </button>
      </div>
      {version !== null && version !== knownVersion && (
        <p role="status" className={styles.version}>
          This report is version {version}. This page knows {knownVersion}, so something may be missing.
        </p>
      )}
      {missing.length > 0 && (
        <p role="status" className={styles.notThere}>
          Not in this report: {allOf(missing.length > 4 ? [...missing.slice(0, 3), `${missing.length - 3} more`] : missing)}.
        </p>
      )}
    </>
  );
}
