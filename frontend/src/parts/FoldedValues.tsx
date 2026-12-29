import { useState } from "react";
import { Answer, Loading } from "@/game/Answer";
import styles from "./FoldedValues.module.css";
import { useLater } from "./useLater";

const importValues = () => import("./InTheFiles").then(({ InTheFiles }) => InTheFiles);

/** For who makes mods. It is loaded when somebody opens it: most readers never do. */
export function FoldedValues({ of }: { of: string }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <details className={styles.values} onToggle={({ currentTarget }) => setOpen(currentTarget.open)}>
      <summary>Values in the game&apos;s files</summary>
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
