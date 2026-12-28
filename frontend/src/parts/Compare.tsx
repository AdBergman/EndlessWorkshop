import { useEffect, useRef, type ReactNode } from "react";
import styles from "./Compare.module.css";

export interface ComparedValue<Thing> {
  title: string;
  cell: (thing: Thing) => ReactNode;
  /** Words of several lines. They begin at the top of their row. */
  isText?: true;
  /** For a value whose difference from the first thing says something. Null: not known. */
  amount?: (thing: Thing) => number | null | undefined;
  /** For a value that a player wants low, such as a price. */
  lessIsBetter?: true;
}

/** What is the same for all of them, in one cell. */
export interface SharedValue {
  title: string;
  shared: ReactNode;
}

/** What belongs to the values above it, as wide as the window: it stays where it is while the things are scrolled sideways. */
export interface WholeRow {
  title: string;
  whole: ReactNode;
}

interface CompareProps<Thing> {
  title: string;
  /** The first is the one the others are measured against. */
  things: Thing[];
  keyOf: (thing: Thing) => string;
  nameOf: (thing: Thing) => string;
  /** Stands under its name. */
  about: (thing: Thing) => ReactNode;
  values: (ComparedValue<Thing> | SharedValue | WholeRow)[];
  onBaseline: (key: string) => void;
  onClose: () => void;
  /** What can be chosen for the whole comparison. */
  children?: ReactNode;
}

export function Compare<Thing>(props: CompareProps<Thing>) {
  const { title, things, keyOf, nameOf, about, values, onBaseline, onClose, children } = props;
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
      <p className={styles.explained}>Differences from {nameOf(baseline)} appear beside each value. Choose a name to change the baseline.</p>
      {children}
      <div className={styles.scroll}>
        <table>
          <thead>
            <tr>
              <td />
              {things.map((thing) => (
                <th key={keyOf(thing)} scope="col">
                  <button onClick={() => onBaseline(keyOf(thing))}>
                    {thing === baseline && "◆ "}
                    {nameOf(thing)}
                  </button>
                  <small>{about(thing)}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {values.map((value) =>
              "whole" in value ? (
                <tr key={value.title}>
                  <td colSpan={things.length + 1} className={styles.whole}>
                    <div>{value.whole}</div>
                  </td>
                </tr>
              ) : (
                <tr key={value.title} className={"isText" in value ? styles.text : undefined}>
                  <th scope="row">{value.title}</th>
                  {"shared" in value ? (
                    <td colSpan={things.length}>{value.shared}</td>
                  ) : (
                    things.map((thing) => (
                      <td key={keyOf(thing)}>
                        {value.cell(thing)}
                        <Difference
                          from={value.amount?.(baseline)}
                          to={value.amount?.(thing)}
                          lessIsBetter={value.lessIsBetter}
                        />
                      </td>
                    ))
                  )}
                </tr>
              ),
            )}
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
