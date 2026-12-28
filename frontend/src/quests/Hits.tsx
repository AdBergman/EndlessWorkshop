import { useRef, type ReactNode } from "react";
import type { QuestSearchAnswer, QuestSpot } from "@/game/questSearchTypes";
import type { QuestRow } from "@/game/questTypes";
import { Notes } from "@/parts/HowItWorks";
import { useMarks } from "@/parts/useMarks";
import { CanGet, isAmong } from "./canGet";
import { EventTable } from "./EventTable";
import { givesOf, variantsOf } from "./gives";
import { QuestTable, type NameRow } from "./QuestTable";
import { Objective, Row } from "./Row";
import { StepLink } from "./StepLink";
import { otherTasksInWords } from "./tasks";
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
              const { word, gives } = answer;
              // The task with the words goes first, and of the rewards only its own count.
              const task = index === spot.answer && spot.task !== undefined ? answer.tasks[spot.task] : undefined;
              const tasks = task ? [task, ...answer.tasks.filter((other) => other !== task)] : answer.tasks;
              const others = tasks.length > 0 && otherTasksInWords(tasks);
              return (
                <Row
                  key={index}
                  word={word}
                  objective={
                    <>
                      <Objective task={tasks.at(0)} isAnswer={word !== undefined} /> {others && <small>{others}</small>}
                    </>
                  }
                  gives={task?.gives && !gives ? [task.gives] : variantsOf(answer)}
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
