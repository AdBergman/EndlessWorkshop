import { Loading } from "./Answer";
import { askedInWords } from "./askedInWords";
import type { FileValue, InTheFilesAnswer } from "./codexTypes";
import styles from "./FoldedValues.module.css";
import { useAnswer } from "./load";
import { NamesByKind } from "./NamesByKind";

const operations: Record<FileValue["how"], string> = {
  adds: "add",
  subtracts: "subtract",
  multiplies: "multiply by",
  divides: "divide by",
  addsAShare: "add a share of",
  sets: "set to",
  atLeast: "at least",
  atMost: "at most",
};

/** The numbers as the game has them, and of a thing with a page of its own also what asks for it. */
export function InTheFiles({ of }: { of: string }) {
  const files = useAnswer<InTheFilesAnswer>(`/things/${encodeURIComponent(of)}/files`);
  if (!files) return <Loading of="values" />;
  const { values = [], askedForBy = [] } = files;
  return (
    <>
      {values.length > 0 && (
        <p className="muted">Only this record's own changes. What other records add to it is not listed.</p>
      )}
      {values.length > 0 && (
        <ul className={styles.numbers}>
          {inRuns(values).map(({ what, how, value, in: where, last }, index) => (
            <li key={index}>
              <span>
                <code>{what}</code>
                {last && (
                  <>
                    {" to "}
                    <code>{last}</code>
                  </>
                )}
              </span>{" "}
              <span>{operations[how]}</span>{" "}
              <span>
                <code>{value}</code>
              </span>
              {where && (
                <>
                  {" "}
                  <span>
                    in <code>{where}</code>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {/* Without values the fold itself is called that. */}
      {values.length > 0 && askedForBy.length > 0 && <h3 className="kicker">Interactions</h3>}
      {askedForBy.map((asking, index) => (
        <div key={index} className={styles.asking}>
          <p>{askedInWords(asking)}</p>
          <NamesByKind things={asking.by.map(({ by }) => ({ ref: by }))} />
        </div>
      ))}
    </>
  );
}

/** Some buildings change the store of 20 resources by the same amount: "Resource11MaxStock to Resource26MaxStock". */
function inRuns(values: FileValue[]): (FileValue & { last?: string })[] {
  const runs: (FileValue & { last?: string })[] = [];
  for (const one of values) {
    const run = runs.at(-1);
    if (run && run.how === one.how && run.value === one.value && run.in === one.in && follows(run.last ?? run.what, one.what)) run.last = one.what;
    else runs.push({ ...one });
  }
  return runs;
}

const follows = (name: string, next: string) =>
  name.replace(/\d+/, (number) => String(Number(number) + 1).padStart(number.length, "0")) === next && name !== next;
