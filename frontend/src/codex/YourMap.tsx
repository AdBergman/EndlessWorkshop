import { useId, useState } from "react";
import { useAddress } from "@/app/useAddress";
import { canBe, choices, read, type Choice } from "./gameMap";
import styles from "./YourMap.module.css";

const and = new Intl.ListFormat("en-GB");

/** For the goals that depend on the map. What a reader says about theirs stands in the address. */
export function YourMap({ goals }: { goals: string[] }) {
  const { params, adjust } = useAddress();
  return (
    <div role="group" aria-label="Your map" className={styles.map}>
      <strong>Your map</strong>
      {choices.map((choice) => (
        <Stepper
          key={choice.name}
          choice={choice}
          value={read(params, choice)}
          onChange={(value) => adjust({ [choice.name]: value === choice.start ? null : `${value}` })}
        />
      ))}
      <small>
        For {and.format(goals)}. The Victory screen of your game has the exact number: how the game rounds, and whether Territories under
        water count, is not known.
      </small>
    </div>
  );
}

function Stepper({ choice, value, onChange }: { choice: Choice; value: number; onChange: (value: number) => void }) {
  const { label, min, max, step } = choice;
  const id = useId();
  /** What stands in the field while somebody types. It can be empty, or a number that cannot be. */
  const [typed, setTyped] = useState<string>();
  const go = (by: number) => {
    setTyped(undefined);
    onChange(Math.min(max, Math.max(min, value + by)));
  };
  return (
    <span className={styles.stepper}>
      <label htmlFor={id}>{label}</label>
      <button aria-label={`Fewer ${label}`} aria-disabled={value === min} onClick={() => go(-step)}>
        −
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={typed ?? value}
        onChange={({ target }) => {
          setTyped(target.value);
          if (canBe(target.valueAsNumber, choice)) onChange(target.valueAsNumber);
        }}
        onBlur={() => setTyped(undefined)}
      />
      <button aria-label={`More ${label}`} aria-disabled={value === max} onClick={() => go(step)}>
        +
      </button>
    </span>
  );
}
