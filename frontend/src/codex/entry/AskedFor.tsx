import { askedInWords } from "@/game/askedInWords";
import type { Asking } from "@/game/codexTypes";
import styles from "./AskedFor.module.css";
import { Causes } from "./Causes";

/** What is different when it is there: each condition, and under it whose it is. */
export const AskedFor = ({ askedForBy }: { askedForBy: Asking[] }) =>
  askedForBy.map((asking, index) => (
    <div key={index} className={styles.asking}>
      <p>{askedInWords(asking)}</p>
      <Causes causes={asking.by} />
    </div>
  ));
