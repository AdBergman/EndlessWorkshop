import { useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type Ref, type RefObject } from "react";
import styles from "./Toolbar.module.css";

/** The line of filters above a table. */
export function Toolbar({ children }: { children: ReactNode }) {
  return <div className={styles.toolbar}>{children}</div>;
}

interface TypedInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onChange: (text: string) => void;
  ref?: Ref<HTMLInputElement>;
}

/**
 * An input whose value stands in the address. The address follows a moment after the keys, so the input keeps its own
 * text: without it fast typing loses letters.
 */
export function TypedInput({ value, onChange, ...rest }: TypedInputProps) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }
  return (
    <input
      {...rest}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(event.target.value);
      }}
    />
  );
}

interface SearchBoxProps {
  label: string;
  /** What can be typed: "Names and what they do: Shield". */
  example?: string;
  /** What stands there instead in a box without room for that. */
  short?: string;
  value: string;
  onChange: (text: string) => void;
  /** Where searching is all that is left to do. */
  autoFocus?: boolean;
  /** It searches the whole site, so the key "/" leads here. */
  "data-searches-all"?: true;
}

export function SearchBox({ label, example, short = "Name or effect", ...input }: SearchBoxProps) {
  const box = useRef<HTMLInputElement>(null);
  const hasRoom = useHasRoom(box, example);
  return (
    <label className={styles.search}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="10" cy="10" r="7" />
        <path d="m15 15 6 6" />
      </svg>
      <TypedInput ref={box} type="search" aria-label={label} placeholder={hasRoom ? (example ?? label) : short} {...input} />
    </label>
  );
}

/** Whether a hint can be read to its end. The filters beside a box leave it more room or less. */
function useHasRoom(box: RefObject<HTMLInputElement | null>, words = "") {
  const [hasRoom, setHasRoom] = useState(true);
  useLayoutEffect(() => {
    const pen = document.createElement("canvas").getContext?.("2d");
    if (!box.current || !pen || !window.ResizeObserver) return;
    const observer = new ResizeObserver(([{ target, contentRect }]) => {
      pen.font = getComputedStyle(target).font;
      setHasRoom(pen.measureText(words).width <= contentRect.width);
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [box, words]);
  return hasRoom;
}

export interface Option {
  value: string;
  name: string;
  /** Options with the same group stand together under its name. */
  group?: string;
}

interface ChoiceProps {
  label: string;
  /** The words for no choice: "All factions". Without them one is always chosen. */
  all?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}

export function Choice({ label, all, options, value, onChange }: ChoiceProps) {
  const groups = [...new Set(options.map((option) => option.group))];
  const inGroup = (group: string | undefined) =>
    options
      .filter((option) => option.group === group)
      .map((option) => (
        <option key={option.value} value={option.value}>
          {option.name}
        </option>
      ));
  return (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {all && <option value="">{all}</option>}
      {groups.map((group) =>
        group ? (
          <optgroup key={group} label={group}>
            {inGroup(group)}
          </optgroup>
        ) : (
          inGroup(group)
        ),
      )}
    </select>
  );
}
