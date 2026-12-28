import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { FactionDot } from "@/game/FactionDot";
import { SiteUpdated } from "@/game/load";
import type { QuestPlace } from "@/game/questTypes";
import type { Hit, Kind, Ref, SearchAnswer, StatusOn } from "@/game/types";
import { sitePagesFor } from "./sitePages";
import { ask, fewestLetters, useSearch } from "./useSearch";
import styles from "./SearchDialog.module.css";

/** A thing of the game, or a page of the site. */
interface Found {
  key: string;
  name: string;
  address: string;
  /** What it is: "Unit". */
  kind: string;
  faction?: Ref;
  place?: QuestPlace;
  line?: string;
}

/** Whoever types "win" wants the page about it more than the first windmill. */
const allFound = ({ q, hits }: SearchAnswer): Found[] => [
  ...sitePagesFor(q).map((page) => ({ ...page, key: page.address, kind: "Page" })),
  ...hits.map(found),
];

const found = (hit: Hit): Found => ({
  key: hit.ref.key,
  name: hit.ref.name,
  address: addressOf(hit.ref),
  kind: kindOf(hit),
  faction: hit.faction ?? hit.place?.faction,
  place: hit.place,
  line: hit.line,
});

/** The search over all sections. The keyboard stays in the box; the arrows choose a row of the list under it. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [typed, setTyped] = useState("");
  // By key and not by place: the list can change after the choice.
  const [chosenKey, setChosenKey] = useState<string>();

  const question = typed.trim();
  const { answer, error, tryAgain } = useSearch(question);
  const isFirstOnItsWay = question.length >= fewestLetters && !answer;
  const rows = answer ? allFound(answer) : [];
  const chosen = rows.findIndex(({ key }) => key === chosenKey);
  const rowId = (row: number) => `${listId}-${row}`;

  useEffect(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    box.current?.focus();
  }, []);

  const open = (one: Found | undefined) => {
    if (!one) return;
    dialog.current?.close();
    navigate(one.address);
  };

  /** The list on the screen may still be the one for fewer letters, so this waits for the answer to what is typed now. */
  const openBest = () =>
    ask(question).then(
      (best) => {
        const isStillTyped = dialog.current?.open && box.current?.value.trim() === question;
        if (isStillTyped) open(allFound(best)[0]);
      },
      () => undefined, // useSearch asked the same and shows it.
    );

  const choose = (row: number) => {
    const next = (row + rows.length) % rows.length;
    setChosenKey(rows[next].key);
    document.getElementById(rowId(next))?.scrollIntoView?.({ block: "nearest" });
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      if (error) tryAgain();
      if (chosen >= 0) open(rows[chosen]);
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
      {rows.length > 0 && (
        <div id={listId} role="listbox" aria-label="Found" aria-busy={answer?.q !== question} className={styles.list}>
          {rows.map((one, row) => (
            <Row key={one.key} id={rowId(row)} found={one} chosen={row === chosen} onOpen={() => dialog.current?.close()} />
          ))}
        </div>
      )}
    </dialog>
  );
}

function Row({ id, found, chosen, onOpen }: { id: string; found: Found; chosen: boolean; onOpen: () => void }) {
  const { name, address, kind, faction, place, line } = found;
  // With Ctrl or Cmd the page opens in another tab, and the list stays for the next one.
  const onClick = (event: MouseEvent) => event.ctrlKey || event.metaKey || onOpen();
  return (
    <Link id={id} role="option" aria-selected={chosen} className={styles.row} to={address} tabIndex={-1} onClick={onClick}>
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

/** Two roads of a story can have the same step. */
function nameOfPlace({ chapter, step, after, afterFailure }: QuestPlace): string {
  const road = after.length > 0 ? ` after ${after.join(" or ")}` : "";
  return `Chapter ${chapter}, step ${step}${road}${afterFailure ? ", only after a failure" : ""}`;
}

const statusOn: Record<StatusOn, string> = {
  army: "Status of an army",
  empire: "Status of an empire",
  haven: "Status of a Haven",
  hero: "Status of a Hero",
  observatory: "Status of an Observatory",
  population: "Status of a Population",
  publicOpinion: "Public Opinion",
  settlement: "Status of a City or Camp",
  territory: "Status of a Territory",
  unit: "Status of a Unit",
};

/** Two statuses can have the same name, and only this tells them apart. */
function kindOf({ ref, on, inBattle }: Hit): string {
  return inBattle ? "Status in battle" : on ? statusOn[on] : nameOf(ref.kind);
}

/** "majorFaction" is a Major faction. */
function nameOf(kind: Kind): string {
  const words = kind.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return words[0].toUpperCase() + words.slice(1);
}
