import { Link } from "react-router-dom";
import { entryAddress } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { EffectRow } from "@/game/codexTypes";
import { Hint } from "@/parts/Hint";
import { effectIcon } from "../effectIcon";
import { EffectIcon } from "../entry/EffectIcon";
import { UnderName, WhatItDoes, WhoBringsIt } from "./WhatItDoes";
import styles from "./Icons.module.css";

/** As a player sees them on a Unit, the bad ones first. Those of which the site has no picture stand below by name. */
export function Icons({ rows }: { rows: EffectRow[] }) {
  const withIcon = rows.filter(({ ref }) => effectIcon(ref.key));
  const others = rows.filter((row) => !withIcon.includes(row));
  const inOrder = [...withIcon.filter((row) => row.negative), ...withIcon.filter((row) => !row.negative)];
  return (
    <>
      {inOrder.length > 0 && (
        <ul className={styles.icons}>
          {inOrder.map((row) => (
            <li key={row.ref.key}>
              <ToEntry row={row} />
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <p className={styles.others}>
          Without an icon:{" "}
          {others.map((row, index) => (
            <span key={row.ref.key}>
              {index > 0 && ", "}
              <ToEntry row={row} />
            </span>
          ))}
        </p>
      )}
    </>
  );
}

function ToEntry({ row }: { row: EffectRow }) {
  const { ref, negative } = row;
  const from = useWhereFrom();
  const preview = (
    <>
      <strong>{ref.name}</strong>
      <UnderName row={row} />
      <WhatItDoes row={row} />
      <p className={styles.who}>
        <WhoBringsIt row={row} />
      </p>
    </>
  );
  return (
    <Hint content={preview}>
      <Link to={entryAddress(ref)} state={{ thing: ref, from } satisfies StepToThing} data-name>
        <EffectIcon thing={ref} isNegative={negative} />
        <span>{ref.name}</span>
        {negative && <span className="heard">, negative</span>}
      </Link>
    </Hint>
  );
}
