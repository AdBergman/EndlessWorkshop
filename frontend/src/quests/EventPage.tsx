import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import type { EventAnswer, EventChoice, EventsAnswer } from "@/game/eventTypes";
import { GameText } from "@/game/GameText";
import { useAnswer, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { allOf } from "@/game/words";
import { SideNav } from "@/parts/SideNav";
import { bookAddress, eventsAddress, isBook, type QuestState } from "./addresses";
import { CanGet } from "./canGet";
import { canGet, comesInWords, forWhom } from "./events";
import { Failed } from "./Failed";
import { AnswersFirst, PageHead, Said } from "./PageHead";
import { linesOf, readersOf, usualReader, withAdvisor, type Reading } from "./reading";
import { Rewards } from "./Rewards";
import { StepLink } from "./StepLink";
import { Buttons, Pages, ReadAs } from "./Talk";
import cards from "./AnswerCard.module.css";
import navStyles from "./StoryNav.module.css";
import styles from "./QuestPage.module.css";

/** Everything about one event: what its answers do, or what is said in it. */
export function EventPage({ eventKey }: { eventKey: string }) {
  const path = `/events/${encodeURIComponent(eventKey)}`;
  // What the link that was followed knows already.
  const known = (useLocation().state as QuestState | null)?.quest;
  const name = known?.key === eventKey ? known.name : undefined;
  return (
    <main className={`page ${styles.page}`}>
      <Answer
        key={path}
        of="event"
        failed={(tryAgain, { status }) => (
          <Frame name={name}>
            <Failed of="event" status={status} tryAgain={tryAgain} all={<Link to={eventsAddress()}>All events</Link>} />
          </Frame>
        )}
      >
        <LoadedEvent path={path} name={name} />
      </Answer>
    </main>
  );
}

function LoadedEvent({ path, name }: { path: string; name?: string }) {
  const event = useAnswer<EventAnswer>(path);
  const [params] = useSearchParams();
  usePlaceOfAddress(!!event);
  if (!event) {
    return (
      <Frame name={name}>
        <p role="status" className={styles.loading}>
          Loading event
        </p>
        <div className={styles.waiting} />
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

/** The other events, and the head. They are there before the answers, and stay when those cannot be loaded. */
const Frame = ({ name, event, children }: { name?: string; event?: EventAnswer; children: ReactNode }) => (
  <>
    <EventNav event={event?.ref} />
    <article>
      {event && (
        <PageSeo title={`${event.ref.name} · Event | ${publicRouteSeo.quests.title}`} description={publicRouteSeo.quests.description} path={addressOf(event.ref) ?? ""} />
      )}
      <PageHead kicker="Event" name={name ?? "Event"} answers={event && "Answers"} />
      {children}
    </article>
  </>
);

function EventNav({ event }: { event?: Ref }) {
  const events = useExtra<EventsAnswer>("/events")?.events;
  return (
    <SideNav
      lists={[
        {
          id: "events",
          label: "Events",
          content: (
            <nav aria-label="Events">
              <Link to={eventsAddress(undefined, event)} className={navStyles.back}>
                ← All events
              </Link>
              <p className={`kicker ${navStyles.group}`}>Events</p>
              <ul>
                {events?.map(({ ref }) => (
                  <li key={ref.key}>
                    <StepLink stop={{ quest: ref }} aria-current={ref.key === event?.key ? "page" : undefined}>
                      {ref.name}
                    </StepLink>
                  </li>
                ))}
              </ul>
            </nav>
          ),
        },
      ]}
    />
  );
}

function Answers({ event }: { event: EventAnswer }) {
  const { answers, broughtBy, once } = event;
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
            <Card answer={answer} />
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
      </div>
    </>
  );
}

/** One of the buttons that the game shows, and what it does. */
function Card({ answer }: { answer: EventChoice }) {
  const { word, says, onlyIf, gives } = answer;
  const [{ faction }] = useMyGame();
  const who = forWhom(answer, faction);
  return (
    <section className={cards.card} aria-label={word}>
      <div>
        <h2>{word}</h2>
        {says && (
          <p className={cards.story}>
            <GameText text={[{ text: says }]} />
          </p>
        )}
        {who && <p className={cards.note}>{who}.</p>}
        {onlyIf.length > 0 && <p className={cards.note}>Not always offered: only if {allOf(onlyIf)}.</p>}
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
    <div className={styles.dialogue}>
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
