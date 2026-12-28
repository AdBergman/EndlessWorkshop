import { useEffect, useRef, type RefObject } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { titleId } from "@/app/place";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import { Answer, Loading } from "@/game/Answer";
import { FactionDot } from "@/game/FactionDot";
import { oneOf } from "@/game/kinds";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { SearchAnswer } from "@/game/types";
import { useMarks } from "@/parts/useMarks";
import { names, walkNames } from "@/parts/walkNames";
import { allFound, nameOfPlace, type Found } from "@/search/found";
import { byName, type CodexList } from "../lists";
import { most, type Asked } from "./asked";
import { KindNav } from "./KindNav";
import { useHits } from "./useHits";
import styles from "./Hits.module.css";

interface HitsProps {
  asked: Asked;
  /** Somebody has pressed Enter after these words. */
  opensFirst: boolean;
  onAll: () => void;
}

/** What a search finds, the best first, or the whole list of a kind by name. */
export function Hits({ asked, opensFirst, onAll }: HitsProps) {
  const { question, list } = asked;
  const { answer, path, hasFailed, isOld } = useHits(asked);
  const [{ faction: mine }] = useMyGame();
  const found = answer && allFound(answer.q === "" ? { ...answer, hits: answer.hits.toSorted(byName) } : answer, mine, !!list);
  const rows = useRef<HTMLUListElement>(null);
  const showAll = useShowAll(rows, found?.rows.length ?? 0, onAll);
  useStartOfList();
  useEffect(() => {
    if (opensFirst && !isOld) rows.current?.querySelector<HTMLElement>(names)?.click();
  }, [opensFirst, isOld]);
  return (
    <div className={styles.page}>
      <KindNav question={question} list={list} answer={answer} />
      <section aria-labelledby={titleId}>
        <h2 id={titleId} tabIndex={-1}>
          <Title question={answer?.q || question} list={list} count={found?.all} />
        </h2>
        {list?.kinds[0] === "trait" && (
          <p>
            <Link to="/factions?view=custom">Traits for a custom faction</Link>
          </p>
        )}
        <p role="status" className="heard">
          {found && !isOld && `${found.all} found`}
        </p>
        {hasFailed || !answer || !found ? (
          path && (
            <Answer key={path} of="search">
              <OnItsWay path={path} />
            </Answer>
          )
        ) : (
          <div aria-busy={isOld} className={styles.found}>
            <Rows q={answer.q} rows={found.rows} list={list} place={rows} />
            {found.all === 0 && <p>{nothingFound(answer.q, !!list)}</p>}
            {answer.all > answer.hits.length && <Rest answer={answer} pages={found.all - answer.all} onAll={showAll} />}
          </div>
        )}
      </section>
    </div>
  );
}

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
function OnItsWay({ path }: { path: string }) {
  useAnswer(path);
  return <Loading of="search" />;
}

interface RowsProps {
  q: string;
  rows: Found[];
  list?: CodexList;
  place: RefObject<HTMLUListElement | null>;
}

function Rows({ q, rows, list, place }: RowsProps) {
  useMarks(place, q);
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

interface RestProps {
  answer: SearchAnswer;
  /** How many pages of the site stand above the hits. */
  pages: number;
  onAll: () => void;
}

function Rest({ answer: { all, hits }, pages, onAll }: RestProps) {
  if (hits.length < most) return <button onClick={onAll}>Show {Math.min(all, most) - hits.length} more</button>;
  return (
    <p className="muted">
      These are the best {most + pages} of {all + pages}. With a kind or another word there are fewer.
    </p>
  );
}
