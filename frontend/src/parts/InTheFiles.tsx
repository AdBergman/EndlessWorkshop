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
  atMost: "at most",
};

/** The numbers as the game has them, and of a thing with a page of its own also what asks for it. */
export function InTheFiles({ of }: { of: string }) {
  const files = useAnswer<InTheFilesAnswer>(`/things/${encodeURIComponent(of)}/files`);
  if (!files) return <Loading of="values" />;
  const { values = [], askedForBy = [], notWith = [] } = files;
  if (values.length + askedForBy.length + notWith.length === 0) return <p>Nothing to add to the words of the page.</p>;
  return (
    <>
      {values.length > 0 && (
        <ul>
          {values.map(({ what, how, value }, index) => (
            <li key={index}>
              <code>{what}</code> {operations[how]} <code>{value}</code>
            </li>
          ))}
        </ul>
      )}
      {askedForBy.length > 0 && <h3 className="kicker">What depends on it</h3>}
      {askedForBy.map((asking, index) => (
        <div key={index} className={styles.asking}>
          <p>{askedInWords(asking)}</p>
          <NamesByKind things={asking.by.map(({ by }) => ({ ref: by }))} />
        </div>
      ))}
      {notWith.length > 0 && (
        <>
          <h3 className="kicker">Not together with it</h3>
          <NamesByKind things={notWith.map((ref) => ({ ref }))} />
        </>
      )}
    </>
  );
}
