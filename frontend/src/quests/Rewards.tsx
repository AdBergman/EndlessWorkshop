import type { Outcome, Outcomes } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { linesOf, lossesFirst } from "./gives";
import { KeptFold } from "./KeptFold";
import { AllValues, Hidden, OutcomeLine } from "./Outcomes";
import styles from "./Rewards.module.css";

interface RewardsProps {
  gives: Outcomes;
  /** Whose story it is. */
  faction?: Ref;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies?: boolean;
  /** It belongs to an event. Much of that takes something. */
  ofEvent?: true;
  /** Several answers bring it: "with both answers". */
  how?: string;
}

/** What an answer or one of its tasks brings, and last what the game does not show. */
export function Rewards({ gives: { shown, notShown }, faction, pacifies, ofEvent, how }: RewardsProps) {
  const [title, nothing] = ofEvent
    ? ["What it does", "Nothing"]
    : pacifies
      ? ["What you get besides the Pacification", "Nothing"]
      : ["What you get", "No reward"];
  const others = shown.filter(({ sort }) => !(pacifies && sort === "pacification"));
  const [{ gives, hidden }] = linesOf({ tasks: [], gives: { shown: others, notShown } });
  return (
    <div className={ofEvent ? `${styles.rewards} ${styles.ofEvent}` : styles.rewards}>
      <h3 className="kicker">{[title, how].filter(Boolean).join(" ")}</h3>
      <ul>
        {lossesFirst(gives).map((reward, index) => (
          <li key={index}>
            <OutcomeLine {...reward} faction={faction} />
            <Details outcome={reward.outcome} />
          </li>
        ))}
        {hidden.length > 0 && (
          <li>
            <Hidden rewards={hidden} faction={faction} />
            {hidden.map(({ outcome }, index) => (
              <Details key={index} outcome={outcome} />
            ))}
          </li>
        )}
      </ul>
      {gives.length + hidden.length === 0 && <p className="muted">{nothing}</p>}
    </div>
  );
}

const Details = ({ outcome: { oneOf, things, amount, level } }: { outcome: Outcome }) => (
  <>
    {oneOf && <OneOf things={things} />}
    <AllValues amount={amount ?? level} />
  </>
);

function OneOf({ things }: { things: Ref[] }) {
  return (
    <KeptFold id={things.map(({ key }) => key).join()} title="Which ones" className={styles.oneOf}>
      <ul>
        {things.map((thing) => (
          <li key={thing.key}>
            <ThingLink thing={thing} />
          </li>
        ))}
      </ul>
    </KeptFold>
  );
}
