import { useEffect, useRef, type ReactNode } from "react";
import { NothingFound } from "@/game/NothingFound";
import type { QuestSearchAnswer, QuestSpot } from "@/game/questSearchTypes";
import type { QuestRow } from "@/game/questTypes";
import { Notes } from "@/parts/HowItWorks";
import { useMarks } from "@/parts/useMarks";
import { CanGet, isAmong } from "./canGet";
import { EventTable } from "./EventTable";
import { givesOf, linesOf } from "./gives";
import { QuestTable, type NameRow } from "./QuestTable";
import { Objectives, Row } from "./Row";
import { StepLink } from "./StepLink";
import { kindInWords, placeInWords } from "./words";
import table from "./QuestTable.module.css";
import rows from "./Row.module.css";
import styles from "./Hits.module.css";

interface HitsProps {
  answer: QuestSearchAnswer;
  /** The tab that is open. What it is about stands first. */
  isEvents: boolean;
  showAll: () => void;
  onClear: () => void;
}

/** What has the words of a search, each with everything that its row says elsewhere: the hit is the answer. */
export function Hits({ answer: { q, quests, events }, isEvents, showAll, onClear }: HitsProps) {
  const place = useRef<HTMLDivElement>(null);
  useMarks(place, q);
  const ofQuests = (
    <Found key="quests" name="Quests" isOfTab={!isEvents} showAll={showAll} {...quests}>
      <QuestTable one="Quest" what="Objective and reward" rows={withTheirCopies(quests.hits).map(questRow)} />
    </Found>
  );
  const ofEvents = (
    <Found key="events" name="Events" isOfTab={isEvents} showAll={showAll} {...events}>
      <EventTable rows={events.hits.map(({ row, spot }) => ({ event: row, above: <Sentence spot={spot} /> }))} />
    </Found>
  );
  return (
    <div ref={place}>
      {quests.found + events.found === 0 && (
        <div className={styles.nothing}>
          <NothingFound question={q} onClear={onClear} />
        </div>
      )}
      {isEvents ? [ofEvents, ofQuests] : [ofQuests, ofEvents]}
    </div>
  );
}

interface FoundProps {
  name: string;
  /** The title of the page says its name and its number already. */
  isOfTab: boolean;
  found: number;
  hits: unknown[];
  showAll: () => void;
  children: ReactNode;
}

function Found({ name, isOfTab, found, hits, showAll, children }: FoundProps) {
  const section = useRef<HTMLElement>(null);
  /** How many rows there were when somebody asked for all: the keyboard goes on with the first new one. */
  const before = useRef(0);
  const rows = () => section.current?.querySelectorAll<HTMLElement>("[data-opens]") ?? [];
  useEffect(() => {
    if (before.current > 0 && document.activeElement === document.body) rows()[before.current]?.focus({ preventScroll: true });
    before.current = 0;
  }, [hits.length]);
  if (found === 0) return null;
  return (
    <section ref={section} aria-labelledby={`found-${name}`} className={styles.found}>
      <h2 id={`found-${name}`} className={isOfTab ? "heard" : undefined}>
        {name} <small>{found}</small>
      </h2>
      {children}
      {found > hits.length && (
        <Notes>
          These are the best {hits.length} of {found}. With more words there are fewer.{" "}
          <button
            className="link"
            onClick={() => {
              before.current = rows().length;
              showAll();
            }}
          >
            Show all {found}
          </button>
        </Notes>
      )}
    </section>
  );
}

/** Where the words stand in something that no row says. */
const Sentence = ({ spot }: { spot: QuestSpot }) =>
  (spot.in === "story" || spot.in === "talk") && spot.line && <p className={styles.sentence}>“{spot.line.replace(/…\.+/g, "…")}”</p>;

type Hit = QuestSearchAnswer["quests"]["hits"][number] & { copies?: QuestRow[] };

/** The road after a failure has most steps of a story once more. Such a step stands with the first one, and not in a row of its own. */
function withTheirCopies(hits: Hit[]): Hit[] {
  const isCopyOf = ({ place: copy }: QuestRow, { place }: QuestRow) =>
    !!copy?.afterFailure &&
    !!place &&
    !place.afterFailure &&
    copy.faction.key === place.faction.key &&
    placeInWords({ ...copy, afterFailure: undefined }) === placeInWords(place);
  return hits
    .filter(({ row }) => !hits.some((other) => isCopyOf(row, other.row)))
    .map((hit) => ({ ...hit, copies: hits.map(({ row }) => row).filter((row) => isCopyOf(row, hit.row)) }));
}

function questRow({ row, spot, copies = [] }: Hit): NameRow {
  const { ref, place, factions, answers } = row;
  // The row only says "One of 38 pieces of equipment".
  const isInLot = answers.flatMap(givesOf).some(({ shown, notShown }) =>
    [...shown, ...notShown].some(({ oneOf, things }) => oneOf && things.some(({ name }) => name === spot.line)),
  );
  const goesOn = !!place && answers.some(({ tasks }) => tasks.some(({ last }) => !last));
  return {
    key: ref.key,
    name: (
      <StepLink stop={{ quest: ref, place }} data-opens>
        {ref.name}
      </StepLink>
    ),
    says: [
      ...(place ? [place.faction.name, placeInWords(place)] : kindInWords(row)),
      ...copies.map((copy) => (
        <StepLink key={copy.ref.key} stop={{ quest: copy.ref, place: copy.place }}>
          Also after a failure
        </StepLink>
      )),
    ],
    what: (
      <>
        <Sentence spot={spot} />
        {isInLot && <p className="muted">{spot.line} is one of the pieces</p>}
        <CanGet value={isAmong(factions)}>
          <ul className={`${rows.list} ${table.lines}`}>
            {answers.map((answer, index) => {
              const { word, tasks } = answer;
              // The task with the words goes first, but not a way out: it stands behind what it is the way out of.
              const task = index === spot.answer && spot.task !== undefined ? tasks[spot.task] : undefined;
              const lines = linesOf(task && !task.instead ? { ...answer, tasks: [task, ...tasks.filter((other) => other !== task)] } : answer);
              return (
                <Row
                  key={index}
                  word={word}
                  lines={lines.map((line, index) => ({
                    ...line,
                    objective: <Objectives lines={lines} index={index} isAnswer={word !== undefined} />,
                    // The end of a whole story is no surprise, and elsewhere nothing ends.
                    ends: goesOn ? line.ends : undefined,
                  }))}
                  nothing="No reward"
                />
              );
            })}
          </ul>
        </CanGet>
      </>
    ),
  };
}
