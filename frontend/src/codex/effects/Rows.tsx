import { Link } from "react-router-dom";
import { entryAddress } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { EffectRow } from "@/game/codexTypes";
import { EffectIcon } from "../entry/EffectIcon";
import { UnderName, WhatItDoes, WhoBringsIt } from "./WhatItDoes";
import styles from "./Rows.module.css";

/** Each with everything that it does. A press anywhere on a row opens its entry. */
export function Rows({ rows }: { rows: EffectRow[] }) {
  const from = useWhereFrom();
  return (
    <ul className={styles.rows}>
      {rows.map((row) => (
        <li key={row.ref.key}>
          <span className={styles.icon}>
            <EffectIcon thing={row.ref} isNegative={row.negative} />
          </span>
          <div>
            <Link to={entryAddress(row.ref)} state={{ thing: row.ref, from } satisfies StepToThing} className={styles.name} data-name>
              {row.ref.name}
            </Link>
            <UnderName row={row} />
          </div>
          <div className={styles.does}>
            <WhatItDoes row={row} />
          </div>
          <div className={styles.who}>
            <WhoBringsIt row={row} />
          </div>
        </li>
      ))}
    </ul>
  );
}
