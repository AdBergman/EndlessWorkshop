import { useRef, type ReactNode } from "react";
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
import styles from "./Hits.module.css";

interface HitsProps {
  answer: QuestSearchAnswer;
  /** The tab that is open. What it is about stands first. */
  isEvents: boolean;
}

/** What has the words of a search, each with everything that its row says elsewhere: the hit is the answer. */
export function Hits({ answer: { q, quests, events }, isEvents }: HitsProps) {
  const place = useRef<HTMLDivElement>(null);
  useMarks(place, q);
  const ofQuests = (
    <Found key="quests" name="Quests" isOfTab={!isEvents} {...quests}>
      <QuestTable one="Quest" what="What to do and what you get" rows={quests.hits.map(questRow)} />
    </Found>
  );
  const ofEvents = (
    <Found key="events" name="Events" isOfTab={isEvents} {...events}>
      <EventTable rows={events.hits.map(({ row, spot }) => ({ event: row, above: <Sentence spot={spot} /> }))} />
    </Found>
  );
  return (
    <div ref={place}>
      {quests.found + events.found === 0 && <p className={styles.nothing}>No quest or event has these words.</p>}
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
  children: ReactNode;
}

const Found = ({ name, isOfTab, found, hits, children }: FoundProps) =>
  found > 0 && (
    <section aria-labelledby={`found-${name}`} className={styles.found}>
      <h2 id={`found-${name}`} className={isOfTab ? "heard" : undefined}>
        {name} <small>{found}</small>
      </h2>
      {children}
      {found > hits.length && (
        <Notes>
          These are the best {hits.length} of {found}. With more words there are fewer.
        </Notes>
      )}
    </section>
  );

/** Where the words stand in something that no row says. */
const Sentence = ({ spot }: { spot: QuestSpot }) =>
  (spot.in === "story" || spot.in === "talk") && spot.line && <p className={styles.sentence}>“{spot.line.replace(/…\.+/g, "…")}”</p>;

function questRow({ row, spot }: { row: QuestRow; spot: QuestSpot }): NameRow {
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
    says: place ? [place.faction.name, placeInWords(place)] : kindInWords(row),
    what: (
      <>
        <Sentence spot={spot} />
        {isInLot && <p className="muted">{spot.line} is one of the pieces</p>}
        <CanGet value={isAmong(factions)}>
          <ul className={table.lines}>
            {answers.map((answer, index) => {
              const { word, tasks } = answer;
              // The task with the words goes first.
              const task = index === spot.answer && spot.task !== undefined ? tasks[spot.task] : undefined;
              const lines = linesOf(task ? { ...answer, tasks: [task, ...tasks.filter((other) => other !== task)] } : answer);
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
