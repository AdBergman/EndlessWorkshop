import { useEffect, useRef, useState } from "react";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { Ref } from "@/game/types";
import styles from "./AddHere.module.css";
import { findTechnologies, inPageOrder } from "./technologyList";

/** More than these are not read. Another letter leaves fewer. */
const mostFound = 8;

interface AddHereProps {
  open: OpenPlan;
  before: Named;
  onChoose: (technology: Ref) => void;
  onClose: () => void;
}

/** A small search for the technology that shall stand before another one. Enter takes the first. */
export function AddHere({ open, before, onChoose, onClose }: AddHereProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    box.current?.focus();
  }, []);

  const { faction, stepOf, isStarting } = open;
  const canStandHere = inPageOrder([...open.technologies.values()]).filter(
    (technology) => isFor(technology, faction) && !stepOf(technology.ref) && !isStarting(technology.ref),
  );
  const { found } = findTechnologies(canStandHere, { q, field: "" });
  const choose = (technology: Ref) => {
    dialog.current?.close();
    onChoose(technology);
  };
  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={`Add a technology before ${before.name}`} closedby="any" onClose={onClose}>
      <button className={`quiet ${styles.close}`} aria-label="Close" onClick={() => dialog.current?.close()}>
        ✕
      </button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          // Without a word nothing is meant yet.
          if (q.trim() && found.length > 0) choose(found[0].ref);
        }}
      >
        <label>
          Add before {before.name}
          <input
            ref={box}
            type="search"
            placeholder="Names and what they open: Bridge"
            autoComplete="off"
            enterKeyHint="go"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </label>
      </form>
      <ul>
        {found.slice(0, mostFound).map(({ ref, era, field }) => (
          <li key={ref.key}>
            <button onClick={() => choose(ref)}>
              {ref.name} <small>{[era ? `Era ${era}` : "From a quest", field].join(" · ")}</small>
            </button>
          </li>
        ))}
      </ul>
      <small role="status">
        {found.length === 0 && "Nothing found that is not in the plan yet."}
        {found.length > mostFound && `${found.length - mostFound} more: type another letter.`}
      </small>
    </dialog>
  );
}
