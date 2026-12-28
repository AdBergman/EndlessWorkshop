import { useEffect, useRef, type RefObject } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { addressInCodex } from "@/app/addresses";
import { titleId } from "@/app/place";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import { Answer, Loading } from "@/game/Answer";
import { FactionDot } from "@/game/FactionDot";
import { oneOf } from "@/game/kinds";
import { useAnswer } from "@/game/load";
import type { SearchAnswer } from "@/game/types";
import { useMarks } from "@/parts/useMarks";
import { names, walkNames } from "@/parts/walkNames";
import { allFound, nameOfPlace, type Found } from "@/search/found";
import { byName, type CodexList } from "../lists";
import { KindNav } from "./KindNav";
import { most, useHits } from "./useHits";
import styles from "./Hits.module.css";

interface HitsProps {
  /** Empty for a whole list. */
  question: string;
  list?: CodexList;
  /** Somebody has pressed Enter after these words. */
  opensFirst: boolean;
  /** Also those after the first hundred. */
  isAll: boolean;
  onAll: () => void;
  /** Of the traits only those that a player's own faction can have. */
  isForOwn: boolean;
  onForOwn: () => void;
}

/** What a search finds, the best first, or the whole list of a kind by name. */
export function Hits({ question, list, opensFirst, isAll, onAll, isForOwn, onForOwn }: HitsProps) {
  const isTraits = list?.kinds[0] === "trait";
  const isFiltered = isTraits && isForOwn;
  const { answer: whole, path, hasFailed, isOld } = useHits({ question, kinds: list?.kinds, isAll: isAll || isFiltered });
  const answer = whole && isFiltered ? forOwn(whole) : whole;
  const rows = useRef<HTMLUListElement>(null);
  const showAll = useShowAll(rows, answer?.hits.length ?? 0, onAll);
  useStartOfList();
  useEffect(() => {
    if (opensFirst && !isOld) rows.current?.querySelector<HTMLElement>(names)?.click();
  }, [opensFirst, isOld]);
  return (
    <div className={styles.page}>
      <KindNav question={question} list={list} answer={whole} />
      <section aria-labelledby={titleId}>
        <h2 id={titleId} tabIndex={-1}>
          <Title question={answer?.q || question} list={list} count={answer?.all} />
        </h2>
        {isTraits && (
          <button aria-pressed={isForOwn} onClick={onForOwn}>
            For a faction of your own
          </button>
        )}
        <p role="status" className="heard">
          {answer && !isOld && `${answer.all} found`}
        </p>
        {hasFailed || !answer ? (
          path && (
            <Answer key={path} of="search">
              <Asked path={path} />
            </Answer>
          )
        ) : (
          <div aria-busy={isOld} className={styles.found}>
            <Rows answer={answer} list={list} place={rows} />
            {answer.all === 0 && <p>{nothingFound(answer.q, isFiltered || !!whole?.all || !!list)}</p>}
            {answer.all > answer.hits.length && <Rest answer={answer} onAll={showAll} />}
          </div>
        )}
      </section>
    </div>
  );
}

const forOwn = (answer: SearchAnswer): SearchAnswer => {
  const hits = answer.hits.filter(({ points }) => points !== undefined);
  return { ...answer, hits, all: hits.length };
};

const nothingFound = (q: string, isInPart: boolean) =>
  isInPart ? `Nothing here is called “${q}”, and nothing says it.` : `Nothing in the game is called “${q}”, and nothing says it. Try a shorter word.`;

function Title({ question, list, count }: { question: string; list?: CodexList; count?: number }) {
  if (!question)
    return (
      <>
        {list?.name} <small>{count}</small>
      </>
    );
  return (
    <>
      {count !== undefined && `${count} for `}“{question}”{list && <small> in {list.name}</small>}
    </>
  );
}

/** Whoever follows a link to a list begins at its top. Whoever types stays in the box, and going back the browser finds the old place. */
function useStartOfList() {
  const { key } = useLocation();
  const isNew = useNavigationType() === "PUSH";
  useEffect(() => {
    if (!isNew) return;
    document.documentElement.scrollTop = 0;
    document.getElementById(titleId)?.focus({ preventScroll: true });
  }, [key, isNew]);
}

/** With all of them there the button is gone, and whoever pressed it goes on at the first row that came. */
function useShowAll(rows: RefObject<HTMLUListElement | null>, count: number, onAll: () => void) {
  const shown = useRef<number>(undefined);
  useEffect(() => {
    if (shown.current === undefined || count <= shown.current) return;
    rows.current?.querySelectorAll<HTMLElement>(names)[shown.current]?.focus({ preventScroll: true });
    shown.current = undefined;
  }, [rows, count]);
  return () => {
    shown.current = count;
    onAll();
  };
}

/** Shows that the search is on its way, and tells the Answer around it when it has failed. */
function Asked({ path }: { path: string }) {
  useAnswer(path);
  return <Loading of="search" />;
}

interface RowsProps {
  answer: SearchAnswer;
  list?: CodexList;
  place: RefObject<HTMLUListElement | null>;
}

function Rows({ answer, list, place }: RowsProps) {
  useMarks(place, answer.q);
  const rows = allFound(answer.q === "" ? { ...answer, hits: answer.hits.toSorted(byName) } : answer, addressInCodex);
  // Under "Traits" no row says that it is a trait.
  const said = list?.kinds.length === 1 ? oneOf(list.kinds[0]) : undefined;
  return (
    <ul ref={place} className={styles.rows} onKeyDown={walkNames}>
      {rows.map((row) => (
        <Row key={row.key} row={row} kind={row.kind === said ? undefined : row.kind} />
      ))}
    </ul>
  );
}

function Row({ row: { name, address, thing, faction, place, points, line }, kind }: { row: Found; kind?: string }) {
  const from = useWhereFrom();
  return (
    <li>
      <Link to={address} state={thing && ({ thing, from } satisfies StepToThing)} data-name>
        <strong>{name}</strong>
        <span className={styles.kind}>
          {kind}
          {faction && (
            <small>
              <FactionDot faction={faction} />
              {faction.name}
            </small>
          )}
          {place && <small>{nameOfPlace(place)}</small>}
          {points !== undefined && (
            <>
              <small>For a faction of your own</small>
              <small>{`${points}`.replace("-", "−")} points</small>
            </>
          )}
        </span>
        {line && <span className={styles.line}>{line}</span>}
      </Link>
    </li>
  );
}

function Rest({ answer: { all, hits }, onAll }: { answer: SearchAnswer; onAll: () => void }) {
  if (hits.length === most) return <p className="muted">These are the best {hits.length} of {all}. With a kind or another word there are fewer.</p>;
  return <button onClick={onAll}>Show {Math.min(all, most) - hits.length} more</button>;
}
