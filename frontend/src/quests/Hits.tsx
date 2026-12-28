import { useRef, type ReactNode } from "react";
import type { QuestSearchAnswer, QuestSpot } from "@/game/questSearchTypes";
import type { QuestRow } from "@/game/questTypes";
import { useMarks } from "@/parts/useMarks";
import { EventItem } from "./AllEvents";
import { CanGet, isAmong } from "./canGet";
import { givesOf, variantsOf } from "./gives";
import { KeptFold } from "./KeptFold";
import { Objective, Row } from "./Row";
import { StepLink } from "./StepLink";
import { otherTasksInWords } from "./tasks";
import { inSentence, kindInWords, placeInWords } from "./words";
import listStyles from "./AllEvents.module.css";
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
    <List key="quests" name="Quests" isOfTab={!isEvents} hits={quests} className={styles.quests}>
      {({ row, spot }) => <QuestHit key={row.ref.key} quest={row} spot={spot} />}
    </List>
  );
  const ofEvents = (
    <List key="events" name="Events" isOfTab={isEvents} hits={events} className={listStyles.events}>
      {({ row, spot }) => (
        <EventItem key={row.ref.key} event={row}>
          <Sentence spot={spot} />
        </EventItem>
      )}
    </List>
  );
  return (
    <div ref={place} className={styles.hits}>
      {isEvents ? [ofEvents, ofQuests] : [ofQuests, ofEvents]}
    </div>
  );
}

/** So many stand open. With all of them the list of the other tab would be out of sight. */
const open = 4;

interface ListProps<Hit> {
  name: string;
  /** The tab says its name and its number already. */
  isOfTab: boolean;
  hits: { found: number; hits: Hit[] };
  className: string;
  children: (hit: Hit) => ReactNode;
}

function List<Hit>({ name, isOfTab, hits: { found, hits }, className, children }: ListProps<Hit>) {
  if (found === 0) return null;
  const rest = hits.slice(open);
  return (
    <section aria-labelledby={`found-${name}`}>
      <h2 id={`found-${name}`} className={isOfTab ? listStyles.title : undefined}>
        {name} <small>{found}</small>
      </h2>
      <ul className={className}>{hits.slice(0, open).map(children)}</ul>
      {rest.length > 0 && (
        <KeptFold id={name} title={`Show ${rest.length} more`} className={styles.more}>
          <ul className={className}>{rest.map(children)}</ul>
          {found > hits.length && <p className="muted">These are the best {hits.length} of {found}. With more words there are fewer.</p>}
        </KeptFold>
      )}
    </section>
  );
}

/** Where the words stand in something that no row says. */
const Sentence = ({ spot }: { spot: QuestSpot }) =>
  (spot.in === "story" || spot.in === "talk") && spot.line && <p className={styles.sentence}>“{spot.line.replace(/…\.+/g, "…")}”</p>;

function QuestHit({ quest, spot }: { quest: QuestRow; spot: QuestSpot }) {
  const { ref, place, factions, answers } = quest;
  // The row only says "One of 38 pieces of equipment".
  const isInLot = answers.flatMap(givesOf).some(({ shown, notShown }) =>
    [...shown, ...notShown].some(({ oneOf, things }) => oneOf && things.some(({ name }) => name === spot.line)),
  );
  return (
    <li>
      <p className={styles.name}>
        <StepLink stop={{ quest: ref, place }} className={listStyles.link}>
          {ref.name}
        </StepLink>{" "}
        <small>{place ? `${place.faction.name} · ${inSentence(placeInWords(place))}` : kindInWords(quest)}</small>
      </p>
      <Sentence spot={spot} />
      {isInLot && <p className="muted">{spot.line} is one of the pieces</p>}
      <CanGet value={isAmong(factions)}>
        <ul className={styles.rows}>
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
    </li>
  );
}
