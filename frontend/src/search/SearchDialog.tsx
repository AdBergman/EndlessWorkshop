import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { StepToThing } from "@/app/whereFrom";
import { Emblem } from "@/game/Emblem";
import { SiteUpdated } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { NothingFound } from "@/game/NothingFound";
import { nameOfPlace, type Found } from "@/game/search/found";
import { Icon } from "@/parts/Icon";
import { Key } from "@/parts/Key";
import { useMarks } from "@/parts/useMarks";
import { ask, fewestLetters, prepareSearch, useSearch } from "./useSearch";
import styles from "./SearchDialog.module.css";

/** The search over all sections. The keyboard stays in the box; the first row is chosen from the start, and the arrows choose another. */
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
  const { rows, all } = answer?.foundFor(mine) ?? { rows: [], all: 0 };
  const byArrows = rows.findIndex(({ key }) => key === chosenKey);
  const chosen = byArrows >= 0 ? byArrows : 0;
  useMarks(list, answer?.q ?? "");
  const rowId = (row: number) => `${listId}-${row}`;

  useEffect(() => {
    if (dialog.current?.open) return;
    prepareSearch();
    dialog.current?.showModal();
    box.current?.focus();
  }, []);

  const leave = () => {
    dialog.current?.close();
    // The browser gives the keyboard back to the button of the search, but it goes on at what was found.
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const open = (one: Found | undefined, q: string) => {
    if (!one) return;
    leave();
    navigate(one.address, { state: stepTo(one, q) });
  };

  /** The list on the screen may still be the one for fewer letters, so this waits for the answer to what is typed now. */
  const openBest = () =>
    ask(question).then(
      (best) => {
        const isStillTyped = dialog.current?.open && box.current?.value.trim() === question;
        if (isStillTyped) open(best.foundFor(mine).rows[0], best.q);
      },
      () => undefined, // useSearch asked the same and shows it.
    );

  /** With Ctrl or Cmd the page opens in another tab, and the list stays for the next one. */
  const closeUnlessBeside = (event: MouseEvent) => event.ctrlKey || event.metaKey || leave();

  const clear = () => {
    setTyped("");
    box.current?.focus();
  };

  const choose = (row: number) => {
    const next = (row + rows.length) % rows.length;
    setChosenKey(rows[next].key);
    document.getElementById(rowId(next))?.scrollIntoView?.({ block: "nearest" });
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      if (error) tryAgain();
      if (answer && byArrows >= 0) open(rows[byArrows], answer.q);
      else if (question.length >= fewestLetters) void openBest();
    } else if (event.key === "ArrowDown" && rows.length > 0) {
      choose(chosen + 1);
    } else if (event.key === "ArrowUp" && rows.length > 0) {
      choose(chosen - 1);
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
      <h2 className="heard">Search all sections</h2>
      <input
        ref={box}
        className={styles.box}
        role="combobox"
        aria-label="Search all sections"
        aria-autocomplete="list"
        aria-expanded={rows.length > 0}
        aria-controls={rows.length > 0 ? listId : undefined}
        aria-activedescendant={rows.length > 0 ? rowId(chosen) : undefined}
        placeholder="Name or effect: dust upkeep"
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
      <div role="status" className={styles.status}>
        {error ? <Failed error={error} /> : isFirstOnItsWay && <Searching />}
        {answer && rows.length === 0 && <NothingFound question={answer.q} onClear={clear} />}
      </div>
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
            All {all} for “{answer.q}” in the Codex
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
  const { key, name, address, kind, icon, faction, place, line, from, byKey } = found;
  return (
    <Link id={id} role="option" aria-selected={chosen} className={styles.row} to={address} state={stepTo(found, q)} tabIndex={-1} onClick={onOpen}>
      {icon && <Icon src={icon} />}
      <span className={styles.name}>
        <strong>{name}</strong>
        {faction && (
          <small>
            <Emblem faction={faction} />
            {faction.name}
          </small>
        )}
        {place && <small>{nameOfPlace(place)}</small>}
      </span>
      {byKey && (
        <code className={styles.line}>
          <Key of={key} />
        </code>
      )}
      {line && <small className={styles.line}>{line}</small>}
      {from && <small className={styles.line}>{from}</small>}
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

function Failed({ error }: { error: unknown }) {
  if (!(error instanceof SiteUpdated)) return <>The search does not answer at the moment. Enter tries again.</>;
  return (
    <>
      The site was updated. <button onClick={() => window.location.reload()}>Reload</button>
    </>
  );
}
