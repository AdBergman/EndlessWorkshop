import { Fragment, use, type ReactNode } from "react";
import { titleId, usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import type { EventChoice, EventRow, EventsAnswer } from "@/game/eventTypes";
import { load, useExtra } from "@/game/load";
import type { Outcome, QuestsAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import { phone, useMedia } from "@/parts/useMedia";
import { eventsAddress } from "./addresses";
import { CanGet, isAmong } from "./canGet";
import { canGet, chosenOf, filtersOf, forWhom, groupsOfEvents, momentInWords } from "./events";
import { KeptFold } from "./KeptFold";
import { OutcomeLine } from "./Outcomes";
import { StepLink } from "./StepLink";
import { lossesFirst } from "./words";
import foldBox from "./foldBox.module.css";
import styles from "./AllEvents.module.css";

/** All events, by what lets them come, with everything that their answers do. */
export const AllEvents = () => (
  <>
    <Answer of="events">
      <Lists />
    </Answer>
    <PageSeo title={`Events | ${publicRouteSeo.quests.title}`} description={publicRouteSeo.quests.description} path={eventsAddress()} />
  </>
);

function Lists() {
  const { events } = use(load<EventsAnswer>("/events"));
  const factions = useExtra<QuestsAnswer>("/quests")?.stories.map(({ faction }) => faction);
  const { params } = useAddress();
  usePlaceOfAddress(true);
  const filters = filtersOf(params);
  const faction = factions?.find(({ key }) => key === filters.faction);
  const { possible, never } = chosenOf(events, filters);
  return (
    <section aria-labelledby={titleId} className={styles.lists}>
      <h2 id={titleId} tabIndex={-1}>
        {/* The tab says it already. */}
        <span className="heard">Events</span>
      </h2>
      {groupsOfEvents(possible).map(({ moment, events }) => (
        <section key={moment ?? "others"}>
          <h3>
            {moment ? capitalized(momentInWords({ moment })) : "On other occasions"} <small>{events.length}</small>
          </h3>
          <List events={events} faction={faction} sayMoment={!moment} />
        </section>
      ))}
      {never.length > 0 && (
        <KeptFold
          id="never"
          className={foldBox.fold}
          title={
            <>
              <strong>Never for {faction ? `the ${faction.name}` : "this faction"}</strong> <small>{never.length}</small>
            </>
          }
        >
          <List events={never} sayMoment />
        </KeptFold>
      )}
    </section>
  );
}

interface ListProps {
  events: EventRow[];
  /** Who plays. What is only for others, or not for others, is not said then. */
  faction?: Ref;
  /** Nothing over the list says when they come. */
  sayMoment: boolean;
}

function List({ events, faction, sayMoment }: ListProps) {
  const isPhone = useMedia(phone);
  return (
    <ul className={styles.events}>
      {events.map((event) => (
        <EventItem key={event.ref.key} event={event} faction={faction} moment={sayMoment} isShort={isPhone} id={event.ref.key} />
      ))}
    </ul>
  );
}

interface EventItemProps {
  event: EventRow;
  faction?: Ref;
  /** With what lets it come. */
  moment?: boolean;
  /** Only the words on the buttons, and the warnings. */
  isShort?: boolean;
  /** The place of the event on the page. */
  id?: string;
  /** What stands between its name and its answers. */
  children?: ReactNode;
}

export const EventItem = ({ event, faction, moment, isShort, id, children }: EventItemProps) => (
  <li>
    <div className={styles.name}>
      <StepLink stop={{ quest: event.ref }} id={id} className={styles.link}>
        {event.ref.name}
      </StepLink>
      {moment && <small>{momentInWords(event)}</small>}
      <small>{forWhom(event, faction)}</small>
    </div>
    <div>
      {children}
      {isShort ? <InShort event={event} faction={faction} /> : <Choices event={event} faction={faction} />}
    </div>
  </li>
);

/** Who does not get an answer, or that not everybody does. */
const exceptionIn = (answer: EventChoice, faction?: Ref) =>
  [forWhom(answer, faction), answer.onlyIf.length > 0 && "not always offered"].filter(Boolean).join(" · ");

function Choices({ event, faction }: Pick<EventItemProps, "event" | "faction">) {
  const isPhone = useMedia(phone);
  return (
    <ul className={styles.answers}>
      {event.answers.map((answer, index) => (
        <li key={index}>
          <p>
            <span className={styles.word}>{answer.word}</span>{" "}
            <small>{exceptionIn(answer, faction)}</small>
          </p>
          <CanGet value={faction ? isAmong([faction]) : (one) => canGet(event, one) && canGet(answer, one)}>
            {lossesFirst(answer.gives.shown).map((outcome, index) => (
              <p key={index}>
                <OutcomeLine outcome={outcome} isPlain={isPhone} />
              </p>
            ))}
          </CanGet>
        </li>
      ))}
    </ul>
  );
}

/** What nobody wants to find out by a press. A smaller yield for some turns is not among it, but what stops an army now is. */
const warned: Outcome["sort"][] = ["amount", "councilorLost", "enemyArmy", "health", "notableLost", "population", "tileSterile", "unitDies"];
const isWarned = ({ sort, gain, mixed, turns }: Outcome) => mixed || (gain === false && (warned.includes(sort) || turns === 1));

/** On a phone: the words on the buttons, and what one should know before a press. The event has the rest. */
const InShort = ({ event: { answers }, faction }: Pick<EventItemProps, "event" | "faction">) => (
  <>
    <p className={styles.words}>
      {answers.map((answer, index) => {
        const exception = exceptionIn(answer, faction);
        return (
          <Fragment key={index}>
            {index > 0 && " · "}
            {answer.word}
            {exception && <small> ({exception})</small>}
          </Fragment>
        );
      })}
    </p>
    {answers.flatMap(({ word, gives }) =>
      gives.shown.filter(isWarned).map((outcome, index) => (
        <p key={`${word} ${index}`} className={styles.warning}>
          {word}: <OutcomeLine outcome={outcome} isPlain />
        </p>
      )),
    )}
  </>
);
