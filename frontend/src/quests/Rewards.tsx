import type { Outcome, Outcomes } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { KeptFold } from "./KeptFold";
import { AllValues, OutcomeLine } from "./Outcomes";
import { conditionOf, lossesFirst } from "./words";
import styles from "./Rewards.module.css";

interface RewardsProps {
  gives: Outcomes;
  /** Whose story it is. */
  faction?: Ref;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies?: boolean;
  /** It belongs to an event. Much of that takes something. */
  ofEvent?: true;
}

/** What an answer or one of its tasks brings, and apart from it what the game does not show. */
export function Rewards({ gives: { shown, notShown }, faction, pacifies, ofEvent }: RewardsProps) {
  const [title, nothing] = ofEvent
    ? ["What it does", "Nothing"]
    : pacifies
      ? ["What you get besides the Pacification", "Nothing"]
      : ["What you get", "No reward"];
  const others = shown.filter(({ sort }) => !(pacifies && sort === "pacification"));
  return (
    <div className={styles.rewards}>
      <h3 className="kicker">{title}</h3>
      <OutcomeList outcomes={others} faction={faction} />
      {others.length + notShown.length === 0 && <p className="muted">{nothing}</p>}
      {notShown.length > 0 && (
        <>
          <p className={styles.notShown}>The game does not show this:</p>
          <OutcomeList outcomes={notShown} faction={faction} />
        </>
      )}
    </div>
  );
}

/** Those with the same condition stand together under it, and first those that everybody gets: below a condition they would seem to be part of it. */
function OutcomeList({ outcomes, faction }: { outcomes: Outcome[]; faction?: Ref }) {
  const sorted = lossesFirst(outcomes);
  const conditions = [...new Set(sorted.map((outcome) => conditionOf(outcome) ?? ""))].toSorted((a, b) => Number(!!a) - Number(!!b));
  return conditions.map((condition) => (
    <div key={condition}>
      {condition && <p className={styles.condition}>{condition}:</p>}
      <ul>
        {sorted
          .filter((outcome) => (conditionOf(outcome) ?? "") === condition)
          .map((outcome, index) => (
            <li key={index}>
              <OutcomeLine outcome={outcome} faction={faction} />
              {outcome.oneOf && <OneOf things={outcome.things} />}
              <AllValues amount={outcome.amount ?? outcome.level} />
            </li>
          ))}
      </ul>
    </div>
  ));
}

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
