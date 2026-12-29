import { Fragment, type ReactNode } from "react";
import type { EventChoice, EventRow } from "@/game/eventTypes";
import type { Outcome } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import type { RowGroup } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import { CanGet, isAmong } from "./canGet";
import { canGet, forWhom, forWhomBesides, momentInWords } from "./events";
import { lossesFirst } from "./gives";
import { OutcomeLine } from "./Outcomes";
import { QuestTable, type NameRow } from "./QuestTable";
import { StepLink } from "./StepLink";
import styles from "./EventTable.module.css";

export interface ToldEvent {
  event: EventRow;
  /** Who plays. What is only for others, or not for others, is not said then. */
  faction?: Ref;
  /** Whom most events of its group leave out. That stands above them. */
  without?: Ref[];
  /** Nothing over the row says when it comes. */
  saysMoment?: boolean;
  /** What stands above its answers. */
  above?: ReactNode;
}

interface EventTableProps {
  rows?: ToldEvent[];
  /** The same in groups. */
  groups?: RowGroup<ToldEvent>[];
}

/** Events with all that each of their answers does. On a phone only with the answers, and what one should know before a press. */
export function EventTable({ rows, groups }: EventTableProps) {
  const isPhone = useMedia(phone);
  const asRow = (told: ToldEvent) => rowOf(told, isPhone);
  return (
    <QuestTable
      one="Event"
      what="Choices"
      rows={rows?.map(asRow)}
      groups={groups?.map((group) => ({ ...group, rows: group.rows.map(asRow) }))}
      empty="No event matches these filters."
    />
  );
}

const rowOf = ({ event, faction, without = [], saysMoment, above }: ToldEvent, isPhone: boolean): NameRow => ({
  key: event.ref.key,
  name: (
    <StepLink stop={{ quest: event.ref }} id={event.ref.key} data-opens>
      {event.ref.name}
    </StepLink>
  ),
  says: [saysMoment && momentInWords(event), faction ? forWhom(event, faction) : forWhomBesides(event, without)],
  what: (
    <>
      {above}
      {isPhone ? <InShort event={event} faction={faction} /> : <Choices event={event} faction={faction} />}
    </>
  ),
});

/** Who does not get an answer, and when the others do. */
function exceptionIn(answer: EventChoice, faction?: Ref): ReactNode {
  const who = forWhom(answer, faction);
  const offered = answer.when && <span className={styles.offered}>only {answer.when}</span>;
  return (who || offered) && <>{who}{who && offered && ", "}{offered}</>;
}

function Choices({ event, faction }: Pick<ToldEvent, "event" | "faction">) {
  return (
    <ul className={styles.answers}>
      {event.answers.map((answer, index) => (
        <li key={index}>
          <p>
            <strong>{answer.word}</strong> <span className="muted">{exceptionIn(answer, faction)}</span>
          </p>
          <CanGet value={faction ? isAmong([faction]) : (one) => canGet(event, one) && canGet(answer, one)}>
            {lossesFirst(answer.gives.shown.map((outcome) => ({ outcome }))).map((reward, index) => (
              <OutcomeLine key={index} {...reward} />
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

/** The words on the buttons, and what one should know before a press. The event has the rest. */
const InShort = ({ event: { answers }, faction }: Pick<ToldEvent, "event" | "faction">) => (
  <>
    <p>
      {answers.map((answer, index) => {
        const exception = exceptionIn(answer, faction);
        return (
          <Fragment key={index}>
            {index > 0 && (index === answers.length - 1 ? " or " : ", ")}
            {answer.word}
            {exception && <span className="muted"> ({exception})</span>}
          </Fragment>
        );
      })}
    </p>
    {answers.flatMap(({ word, gives }) =>
      gives.shown.filter(isWarned).map((outcome, index) => <OutcomeLine key={`${word} ${index}`} before={word} outcome={outcome} isPlain />),
    )}
  </>
);
