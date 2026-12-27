import { useEffect, useRef, type ReactNode } from "react";
import styles from "./Compare.module.css";

export interface ComparedValue<Thing> {
  title: string;
  cell: (thing: Thing) => ReactNode;
  /** For a value whose difference from the first thing says something. Null: not known. */
  amount?: (thing: Thing) => number | null | undefined;
  /** For a value that a player wants low, such as a price. */
  lessIsBetter?: true;
}

interface CompareProps<Thing> {
  title: string;
  /** The first is the one the others are measured against. */
  things: Thing[];
  keyOf: (thing: Thing) => string;
  nameOf: (thing: Thing) => string;
  values: ComparedValue<Thing>[];
  onBaseline: (key: string) => void;
  onClose: () => void;
}

export function Compare<Thing>({ title, things, keyOf, nameOf, values, onBaseline, onClose }: CompareProps<Thing>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const baseline = things[0];

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={title} onClose={onClose}>
      <button className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
        ✕
      </button>
      <h2>{title}</h2>
      <p>Differences from {nameOf(baseline)} appear beside each value. Choose a name to change the baseline.</p>
      <div className={styles.scroll}>
        <table>
          <thead>
            <tr>
              <td />
              {things.map((thing) => (
                <th key={keyOf(thing)} scope="col">
                  <button className="quiet" onClick={() => onBaseline(keyOf(thing))}>
                    {thing === baseline && "◆ "}
                    {nameOf(thing)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {values.map((value) => (
              <tr key={value.title}>
                <th scope="row">{value.title}</th>
                {things.map((thing) => (
                  <td key={keyOf(thing)}>
                    {value.cell(thing)}
                    <Difference
                      from={value.amount?.(baseline)}
                      to={value.amount?.(thing)}
                      lessIsBetter={value.lessIsBetter}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </dialog>
  );
}

interface DifferenceProps {
  from: number | null | undefined;
  to: number | null | undefined;
  lessIsBetter?: boolean;
}

function Difference({ from, to, lessIsBetter = false }: DifferenceProps) {
  // Against something that is not known there is no difference to show.
  if (from == null || to == null || from === to) return null;
  const difference = Number((to - from).toFixed(2));
  const isBetter = difference > 0 !== lessIsBetter;
  return (
    <span className={isBetter ? styles.better : styles.worse} title={isBetter ? "Better" : "Worse"}>
      {difference > 0 ? "+" : "−"}
      {Math.abs(difference)}
    </span>
  );
}
