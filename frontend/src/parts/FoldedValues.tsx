import { useState } from "react";
import { Answer, Loading } from "@/game/Answer";
import type { ThingWithFiles } from "@/game/types";
import styles from "./FoldedValues.module.css";
import { useLater } from "./useLater";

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
      <summary>{has === "values" ? "Values in the game's files" : "What depends on it in the game's files"}</summary>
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
