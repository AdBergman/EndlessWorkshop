import { useState } from "react";
import styles from "./PlaceField.module.css";

interface PlaceFieldProps {
  id: string;
  name: string;
  place: number;
  /** The highest place there is. */
  last: number;
  onMove: (place: number) => void;
}

/** The place of a technology as a number to type over. Enter moves it there, Escape or leaving gives the old number back. */
export function PlaceField({ id, name, place, last, onMove }: PlaceFieldProps) {
  const [typed, setTyped] = useState<string>();
  const move = () => {
    const wanted = Math.min(Math.max(Math.round(Number(typed)), 1), last);
    setTyped(undefined);
    if (typed && wanted && wanted !== place) onMove(wanted);
  };
  return (
    <input
      id={id}
      className={styles.field}
      // The keyboard that a phone shows for a number of this type has an Enter.
      type="number"
      enterKeyHint="go"
      min={1}
      max={last}
      aria-label={`Place of ${name}`}
      value={typed ?? place}
      onChange={(event) => setTyped(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={() => setTyped(undefined)}
      onKeyDown={(event) => {
        if (event.key === "Enter") move();
        if (event.key === "Escape" && typed !== undefined) {
          // One press closes one thing: the opened row listens too.
          event.stopPropagation();
          setTyped(undefined);
        }
      }}
    />
  );
}
