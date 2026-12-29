import { useState } from "react";
import { flushSync } from "react-dom";
import styles from "./NumberField.module.css";

interface NumberFieldProps {
  id?: string;
  label: string;
  value: number;
  lowest: number;
  highest: number;
  /** Leaving the field takes the number too. Without it that gives the old one back. */
  takesOnLeave?: true;
  onChange: (value: number) => void;
}

/** A number to type over. Enter takes it, Escape gives the old one back. */
export function NumberField({ id, label, value, lowest, highest, takesOnLeave, onChange }: NumberFieldProps) {
  const [typed, setTyped] = useState<string>();
  const take = () => {
    const wanted = Math.min(Math.max(Math.round(Number(typed)), lowest), highest);
    setTyped(undefined);
    // An empty field is no number.
    if (typed && wanted !== value) onChange(wanted);
  };
  return (
    <input
      id={id}
      className={styles.field}
      // The keyboard that a phone shows for a number of this type has an Enter.
      type="number"
      enterKeyHint="go"
      min={lowest}
      max={highest}
      aria-label={label}
      value={typed ?? value}
      onChange={(event) => setTyped(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={() => (takesOnLeave ? take() : setTyped(undefined))}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          const field = event.currentTarget;
          flushSync(take);
          // It can move to another part of the page with its number, and the keyboard goes along.
          if (id && !field.isConnected) document.getElementById(id)?.focus();
        }
        if (event.key === "Escape" && typed !== undefined) {
          // One press closes one thing: the opened row listens too.
          event.stopPropagation();
          setTyped(undefined);
        }
      }}
    />
  );
}
