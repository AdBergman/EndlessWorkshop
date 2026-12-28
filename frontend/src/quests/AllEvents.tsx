import { use } from "react";
import { titleId, usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import type { EventChoice, EventRow, EventsAnswer } from "@/game/eventTypes";
import { load, useExtra } from "@/game/load";
import type { Outcome, QuestsAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { Choice, Toolbar } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { eventsAddress } from "./addresses";
import { CanGet, isAmong } from "./canGet";
import { canGet, fits, forWhom, groupsOfEvents, momentInWords } from "./events";
import { KeptFold } from "./KeptFold";
import { OutcomeLine } from "./Outcomes";
import { StepLink } from "./StepLink";
import { capital, lossesFirst } from "./words";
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
  const factions = useExtra<QuestsAnswer>("/quests")?.stories.map(({ faction }) => faction) ?? [];
  const { params, adjust } = useAddress();
  usePlaceOfAddress(true);
  const key = params.get("faction");
  const faction = factions.find((one) => one.key === key);
  const filters = { stays: params.has("stays"), takes: params.has("takes") };
  const toggle = (name: "stays" | "takes") => adjust({ [name]: filters[name] ? null : "1" });

  const found = events.filter((event) => fits(event, filters));
  const never = key ? found.filter((event) => !canGet(event, { key })) : [];
  return (
    <>
      <Toolbar>
        <Choice
          label="Faction"
          all="All factions"
          options={factions.map(({ key, name }) => ({ value: key, name }))}
          value={faction?.key ?? ""}
          onChange={(faction) => adjust({ faction })}
        />
        <span className={styles.filters}>
          <button aria-pressed={filters.stays} onClick={() => toggle("stays")}>
            Gives something that stays
          </button>
          <button aria-pressed={filters.takes} onClick={() => toggle("takes")}>
            Takes something
          </button>
        </span>
        <small className={styles.count} aria-live="polite">
          {countOf(found.length - never.length, events.length, "events")}
        </small>
      </Toolbar>
      <section aria-labelledby={titleId} className={styles.lists}>
        <h2 id={titleId} tabIndex={-1} className={styles.title}>
          Events
        </h2>
        {groupsOfEvents(found.filter((event) => !never.includes(event))).map(({ moment, events }) => (
          <section key={moment ?? "others"}>
            <h3>
              {moment ? capital(momentInWords({ moment })) : "On other occasions"} <small>{events.length}</small>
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
    </>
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
      {events.map((event) => {
        const { ref, onlyFor, answers } = event;
        return (
          <li key={ref.key}>
            <p className={styles.name}>
              <StepLink stop={{ quest: ref }} id={ref.key} className={styles.link}>
                {ref.name}
              </StepLink>
              {sayMoment && <small>{momentInWords(event)}</small>}
              <small>{forWhom({ onlyFor, notFor: [] }, faction)}</small>
            </p>
            {isPhone ? <InShort answers={answers} /> : <Choices event={event} faction={faction} />}
          </li>
        );
      })}
    </ul>
  );
}

const Choices = ({ event, faction }: { event: EventRow; faction?: Ref }) => (
  <ul className={styles.answers}>
    {event.answers.map((answer, index) => (
      <li key={index}>
        <p>
          <span className={styles.word}>{answer.word}</span>{" "}
          <small>{[forWhom(answer, faction), answer.onlyIf.length > 0 && "not always offered"].filter(Boolean).join(" · ")}</small>
        </p>
        <CanGet value={faction ? isAmong([faction]) : (one) => canGet(event, one) && canGet(answer, one)}>
          {lossesFirst(answer.gives.shown).map((outcome, index) => (
            <p key={index}>
              <OutcomeLine outcome={outcome} />
            </p>
          ))}
        </CanGet>
      </li>
    ))}
  </ul>
);

/** What nobody wants to find out by a press. A smaller yield for some turns is not among it, but what stops an army now is. */
const warned: Outcome["sort"][] = ["amount", "councilorLost", "enemyArmy", "health", "notableLost", "population", "tileSterile", "unitDies"];
const isWarned = ({ sort, gain, turns }: Outcome) => gain === false && (warned.includes(sort) || turns === 1);

/** On a phone: the words on the buttons, and what one should know before a press. The event has the rest. */
const InShort = ({ answers }: { answers: EventChoice[] }) => (
  <>
    <p className={styles.words}>{answers.map(({ word }) => word).join(" · ")}</p>
    {answers.flatMap(({ word, gives }) =>
      gives.shown.filter(isWarned).map((outcome, index) => (
        <p key={`${word} ${index}`} className={styles.warning}>
          {word}: <OutcomeLine outcome={outcome} isPlain />
        </p>
      )),
    )}
  </>
);
