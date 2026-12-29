import { useState } from "react";
import { useLater } from "@/parts/useLater";
import { Answer, Loading } from "./Answer";
import styles from "./FoldedValues.module.css";
import type { ThingWithFiles } from "./types";

const importValues = () => import("./InTheFiles").then(({ InTheFiles }) => InTheFiles);

interface FoldedValuesProps {
  /** The key of the thing. */
  of: string;
  has: ThingWithFiles["inFiles"];
}

/** For who makes mods. It is loaded when somebody opens it: most readers never do. */
export function FoldedValues({ of, has }: FoldedValuesProps) {
  const [isOpen, setOpen] = useState(false);
  return (
    <details className={styles.values} onToggle={({ currentTarget }) => setOpen(currentTarget.open)}>
      <summary>{has === "values" ? "Values in the game's files" : "Interactions in the game's files"}</summary>
      {isOpen && (
        <Answer of="values">
          <Values of={of} />
        </Answer>
      )}
    </details>
  );
}

function Values({ of }: { of: string }) {
  const InTheFiles = useLater(importValues, true);
  return InTheFiles ? <InTheFiles of={of} /> : <Loading of="values" />;
}
