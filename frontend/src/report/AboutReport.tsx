import { NotKnown } from "@/game/NotKnown";
import { Explained, Part } from "@/parts/HowItWorks";
import { Facts } from "@/parts/Opened";
import { Choice } from "@/parts/Toolbar";
import { inWords, type EmpireName } from "./empires";
import { setLoadedReport, type LoadedReport } from "./loadedReport";
import styles from "./ReportPage.module.css";

/** At the foot of every part: what there is to know about the file. */
export function AboutReport({ loaded, names }: { loaded: LoadedReport; names: Map<number, EmpireName> }) {
  const { fileName, report, you } = loaded;
  const { version, writtenAt, gameId, missing } = report;
  const mine = names.get(you);
  return (
    <Explained id="report" title="About this report">
      <Part title="The file">
        <div className={styles.file}>
          <Facts
            facts={[
              ["Name", fileName],
              ["Written", writtenAt?.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }) ?? <NotKnown />],
              ["Version", version ?? <NotKnown />],
              ["Game", gameId ?? <NotKnown />],
              ["Missing", missing.length > 0 && missing.join(", ")],
            ]}
          />
        </div>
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
        <p>The file stays on your computer. Your browser reads it; it is not sent to us or to anybody else.</p>
        <p>It is gone when you close this window.</p>
      </Part>
    </Explained>
  );
}
