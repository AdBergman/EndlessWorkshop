import { Loading } from "@/game/Answer";
import { askedInWords } from "@/game/askedInWords";
import type { FileValue, InTheFilesAnswer } from "@/game/codexTypes";
import { useAnswer } from "@/game/load";
import { NamesByKind } from "@/game/NamesByKind";
import styles from "./FoldedValues.module.css";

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
        <p className="muted">Only this record's own numbers. Effects from other records, such as adjacency, are not listed.</p>
      )}
      {values.length > 0 && (
        <ul>
          {values.map(({ what, how, value }, index) => (
            <li key={index}>
              <code>{what}</code> {operations[how]} <code>{value}</code>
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
