import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { StepToThing } from "@/app/whereFrom";
import { FactionDot } from "@/game/FactionDot";
import { SiteUpdated } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { useMarks } from "@/parts/useMarks";
import { allFound, nameOfPlace, type Found } from "./found";
import { ask, fewestLetters, useSearch } from "./useSearch";
import styles from "./SearchDialog.module.css";

/** The search over all sections. The keyboard stays in the box; the arrows choose a row of the list under it. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [{ faction: mine }] = useMyGame();
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [typed, setTyped] = useState("");
  // By key and not by place: the list can change after the choice.
  const [chosenKey, setChosenKey] = useState<string>();

  const question = typed.trim();
  const { answer, error, tryAgain } = useSearch(question);
  const isFirstOnItsWay = question.length >= fewestLetters && !answer;
  const { rows, all } = answer ? allFound(answer, mine) : { rows: [], all: 0 };
  const chosen = rows.findIndex(({ key }) => key === chosenKey);
  useMarks(list, answer?.q ?? "");
  const rowId = (row: number) => `${listId}-${row}`;

  useEffect(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    box.current?.focus();
  }, []);

  const open = (one: Found | undefined, q: string) => {
    if (!one) return;
    dialog.current?.close();
    navigate(one.address, { state: stepTo(one, q) });
  };

  /** The list on the screen may still be the one for fewer letters, so this waits for the answer to what is typed now. */
  const openBest = () =>
    ask(question).then(
      (best) => {
        const isStillTyped = dialog.current?.open && box.current?.value.trim() === question;
        if (isStillTyped) open(allFound(best, mine).rows[0], best.q);
      },
      () => undefined, // useSearch asked the same and shows it.
    );

  /** With Ctrl or Cmd the page opens in another tab, and the list stays for the next one. */
  const closeUnlessBeside = (event: MouseEvent) => event.ctrlKey || event.metaKey || dialog.current?.close();

  const choose = (row: number) => {
    const next = (row + rows.length) % rows.length;
    setChosenKey(rows[next].key);
    document.getElementById(rowId(next))?.scrollIntoView?.({ block: "nearest" });
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      if (error) tryAgain();
      if (answer && chosen >= 0) open(rows[chosen], answer.q);
      else if (question.length >= fewestLetters) void openBest();
    } else if (event.key === "ArrowDown" && rows.length > 0) {
      choose(chosen + 1);
    } else if (event.key === "ArrowUp" && rows.length > 0) {
      choose(chosen < 0 ? -1 : chosen - 1);
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label="Search all sections" closedby="any" onClose={onClose}>
      <button className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
        ✕
      </button>
      <h2>Search all sections</h2>
      <input
        ref={box}
        className={styles.box}
        role="combobox"
        aria-label="Search all sections"
        aria-autocomplete="list"
        aria-expanded={rows.length > 0}
        aria-controls={rows.length > 0 ? listId : undefined}
        aria-activedescendant={chosen >= 0 ? rowId(chosen) : undefined}
        placeholder="A name, or what it does: dust upkeep"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="go"
        value={typed}
        onChange={(event) => {
          setTyped(event.target.value);
          setChosenKey(undefined);
        }}
        onKeyDown={onKey}
      />
      <p role="status" className={styles.status}>
        {error ? <Failed error={error} /> : isFirstOnItsWay && <Searching />}
        {answer && (rows.length > 0 ? <Keys /> : `Nothing found for “${answer.q}”.`)}
      </p>
      {answer && rows.length > 0 && (
        <div ref={list} id={listId} role="listbox" aria-label="Found" aria-busy={answer.q !== question} className={styles.list}>
          {rows.map((one, row) => (
            <Row key={one.key} id={rowId(row)} found={one} q={answer.q} chosen={row === chosen} onOpen={closeUnlessBeside} />
          ))}
        </div>
      )}
      {answer && all > rows.length && (
        <p className={styles.all}>
          <Link to={contentsAddress({ q: answer.q })} onClick={closeUnlessBeside}>
            All {all} for “{answer.q}” in the Codex ›
          </Link>
        </p>
      )}
    </dialog>
  );
}

/** The entry of the Codex then has all that this finds beside it. */
const stepTo = ({ thing }: Found, q: string): StepToThing | undefined =>
  thing && { thing, from: { name: `“${q}”`, address: contentsAddress({ q }), steps: 0 } };

interface RowProps {
  id: string;
  found: Found;
  /** What it is an answer to. */
  q: string;
  chosen: boolean;
  onOpen: (event: MouseEvent) => void;
}

function Row({ id, found, q, chosen, onOpen }: RowProps) {
  const { name, address, kind, faction, place, line } = found;
  return (
    <Link id={id} role="option" aria-selected={chosen} className={styles.row} to={address} state={stepTo(found, q)} tabIndex={-1} onClick={onOpen}>
      <span className={styles.name}>
        <strong>{name}</strong>
        {faction && (
          <small>
            <FactionDot faction={faction} />
            {faction.name}
          </small>
        )}
        {place && <small>{nameOfPlace(place)}</small>}
      </span>
      {line && <small className={styles.line}>{line}</small>}
      <span className={styles.kind}>{kind}</span>
    </Link>
  );
}

/** On a fast line nobody sees it. */
function Searching() {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlow(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  return isSlow && "Searching…";
}

function Keys() {
  return <span className={styles.keys}>↑ ↓ choose · Enter opens · Esc closes</span>;
}

function Failed({ error }: { error: unknown }) {
  if (!(error instanceof SiteUpdated)) return <>The search does not answer at the moment. Enter tries again.</>;
  return (
    <>
      The site was updated. <button onClick={() => window.location.reload()}>Reload</button>
    </>
  );
}
