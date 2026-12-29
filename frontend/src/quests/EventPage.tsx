import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { NotHere } from "@/components/Seo/NotHere";
import PageSeo from "@/components/Seo/PageSeo";
import { Answer } from "@/game/Answer";
import type { EventAnswer, EventChoice } from "@/game/eventTypes";
import { theFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { allOf } from "@/game/words";
import { ForModders } from "@/parts/Opened";
import { bookAddress, eventsAddress, isBook, type QuestState } from "./addresses";
import { CanGet } from "./canGet";
import { canGet, comesInWords, forWhom } from "./events";
import { Failed } from "./Failed";
import { AnswersFirst, PageHead, Parts, Said } from "./PageHead";
import { linesOf, readersOf, usualReader, withAdvisor, type Reading } from "./reading";
import { Rewards } from "./Rewards";
import { Buttons, Pages, ReadAs } from "./Talk";
import columns from "./AnswerColumn.module.css";
import book from "./Book.module.css";
import styles from "./QuestPage.module.css";

/** Everything about one event: what its answers do, or what is said in it. */
export function EventPage({ eventKey }: { eventKey: string }) {
  const path = `/events/${encodeURIComponent(eventKey)}`;
  // What the link that was followed knows already.
  const known = (useLocation().state as QuestState | null)?.quest;
  const name = known?.key === eventKey ? known.name : undefined;
  return (
    <Answer
      key={path}
      of="event"
      failed={(tryAgain, { status }) => (
        <Frame name={name}>
          {status === 404 && <NotHere thing="event" />}
          <Failed of="event" status={status} tryAgain={tryAgain} all={<Link to={eventsAddress()}>All events</Link>} />
        </Frame>
      )}
    >
      <LoadedEvent path={path} name={name} />
    </Answer>
  );
}

function LoadedEvent({ path, name }: { path: string; name?: string }) {
  const event = useAnswer<EventAnswer>(path);
  const [params] = useSearchParams();
  usePlaceOfAddress(!!event);
  if (!event) {
    return (
      <Frame name={name}>
        <p role="status" className="muted">
          Loading event
        </p>
      </Frame>
    );
  }
  return (
    <Frame name={event.ref.name} event={event}>
      {isBook(params) ? (
        <Dialogue event={event} />
      ) : (
        <AnswersFirst said={<Said question={event.question} />}>
          <Answers event={event} />
        </AnswersFirst>
      )}
    </Frame>
  );
}

/** The head is there before the answers, and stays when those cannot be loaded. */
const Frame = ({ name, event, children }: { name?: string; event?: EventAnswer; children: ReactNode }) => (
  <article className={styles.reading}>
    {event && <PageSeo {...event.heading} path={addressOf(event.ref)} />}
    <PageHead name={name ?? "Event"} facts={["Event"]}>
      {event && <Parts answers="Answers" />}
    </PageHead>
    {children}
  </article>
);

function Answers({ event }: { event: EventAnswer }) {
  const { answers, nobodys, broughtBy, once } = event;
  const [{ faction }] = useMyGame();
  const who = forWhom(event);
  const isNever = !!faction && !canGet(event, faction);
  return (
    <>
      {isNever && (
        <p className={styles.facts}>
          <strong>{who}.</strong>
        </p>
      )}
      <div className={styles.answers} style={{ "--answers": answers.length } as CSSProperties}>
        {answers.map((answer, index) => (
          <CanGet key={index} value={(faction) => canGet(event, faction) && canGet(answer, faction)}>
            <WhatItDoes answer={answer} />
          </CanGet>
        ))}
      </div>
      <div className={styles.facts}>
        <p>{comesInWords(event)}.</p>
        {broughtBy.length > 0 && (
          <p>Only the {allOf(broughtBy.map(({ name }) => name))} can bring it about. The others in the same game get it then, too.</p>
        )}
        <p>{once ? "Once in a game for each empire." : "Can come again, once the other events of its kind have come."}</p>
        {who && !isNever && <p>{who}.</p>}
        {nobodys.map(({ word, onlyFor }) => (
          <p key={word} className="muted">
            Nobody gets the answer “{word}”: it is only for {theFactions(onlyFor)}, and the event never comes to them.
          </p>
        ))}
      </div>
      <div className={styles.key}>
        <ForModders thing={event} />
      </div>
    </>
  );
}

/** One of the buttons that the game shows, and what it does. */
function WhatItDoes({ answer }: { answer: EventChoice }) {
  const { word, says, onlyIf, gives } = answer;
  const [{ faction }] = useMyGame();
  const who = forWhom(answer, faction);
  return (
    <section className={columns.answer} aria-label={word}>
      <div>
        <h2>{word}</h2>
        {says && (
          <p className={columns.story}>
            <GameText text={[{ text: says }]} />
          </p>
        )}
        {who && <p className={columns.note}>{who}.</p>}
        {onlyIf.length > 0 && <p className={columns.note}>Not always offered: only if {allOf(onlyIf)}.</p>}
      </div>
      <Rewards gives={gives} ofEvent />
    </section>
  );
}

/** What is said before the answer, and below it what follows. */
function Dialogue({ event: { ref, opening, after, answers, onlyFor } }: { event: EventAnswer }) {
  const navigate = useNavigate();
  const state = useLocation().state as QuestState | null;
  const [{ faction: mine }] = useMyGame();
  const reading: Reading = state?.reading ?? { from: { quest: ref }, picked: {} };
  const change = (changes: Partial<Reading>) =>
    navigate(bookAddress(ref), { replace: true, state: { quest: ref, stays: true, reading: { ...reading, ...changes } } satisfies QuestState });

  const pages = [opening, ...after].flat();
  const readers = readersOf(pages, onlyFor.length > 0 ? onlyFor : null);
  const as = reading.as ?? usualReader(readers, mine?.key, onlyFor.length === 0);
  const picked = reading.picked[ref.key]?.answer;
  const before = linesOf(withAdvisor(opening, pages, as), as, []);
  return (
    <div className={book.book}>
      <ReadAs readers={readers} as={as} onChange={(as) => change({ as })} />
      <Pages lines={before.lines} />
      <Buttons
        title="What do you answer?"
        isAnswer
        options={answers.map(({ word }) => word)}
        pressed={picked}
        onPress={(answer) => change({ picked: { [ref.key]: { answer, version: 0 } } })}
      />
      {picked !== undefined && <Pages key={picked} lines={linesOf(withAdvisor(after[picked] ?? [], pages, as), as, before.ruledOut).lines} />}
    </div>
  );
}
