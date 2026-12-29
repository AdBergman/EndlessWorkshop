import type { Outcome, Outcomes } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { bringsNothing, linesOf, lossesFirst, without, type Line } from "./gives";
import { KeptFold } from "./KeptFold";
import { AllValues, Hidden, OutcomeLine } from "./Outcomes";
import { wearersOf } from "./words";
import styles from "./Rewards.module.css";
import rows from "./Row.module.css";

type Given = Pick<Line, "gives" | "hidden">;

interface RewardsProps {
  gives: Outcomes;
  /** Whose story it is. */
  faction?: Ref;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies?: boolean;
  /** It belongs to an event. Much of that takes something. */
  ofEvent?: true;
  /** What every answer brings. It stands once, above them. */
  besides?: Given;
}

/** What an answer or one of its tasks brings, and last what the game does not show. */
export function Rewards({ gives: { shown, notShown }, faction, pacifies, ofEvent, besides }: RewardsProps) {
  const others = shown.filter(({ sort }) => !(pacifies && sort === "pacification"));
  const [{ gives, hidden }] = linesOf({ tasks: [], gives: { shown: others, notShown } });
  const own = { gives: without(gives, besides?.gives), hidden: without(hidden, besides?.hidden) };
  if (besides && bringsNothing(own)) return null;
  return (
    <div>
      <h3 className={rows.label}>{ofEvent ? "Effect" : "Reward"}</h3>
      <RewardList
        {...own}
        before={besides && "Also"}
        faction={faction}
        nothing={ofEvent ? "No effect" : pacifies ? "Only the Pacification" : "No reward"}
      />
    </div>
  );
}

interface RewardListProps extends Given {
  faction?: Ref;
  /** The words before the first of it: "Either choice". */
  before?: string;
  nothing?: string;
}

export function RewardList({ gives, hidden, faction, before, nothing }: RewardListProps) {
  if (gives.length + hidden.length === 0) return <p className="muted">{nothing}</p>;
  return (
    <ul className={styles.rewards}>
      {lossesFirst(gives).map((reward, index) => (
        <li key={index}>
          <OutcomeLine {...reward} before={index === 0 ? before : undefined} faction={faction} isListed />
          <Details outcome={reward.outcome} />
        </li>
      ))}
      {hidden.length > 0 && (
        <li>
          <Hidden rewards={hidden} before={gives.length > 0 ? "Also" : before} faction={faction} isListed />
          {hidden.map(({ outcome }, index) => (
            <Details key={index} outcome={outcome} />
          ))}
        </li>
      )}
    </ul>
  );
}

const Details = ({ outcome }: { outcome: Outcome }) => (
  <>
    {outcome.oneOf && <OneOf outcome={outcome} />}
    <AllValues amount={outcome.amount ?? outcome.level} />
  </>
);

function OneOf({ outcome }: { outcome: Outcome }) {
  const { things } = outcome;
  return (
    <KeptFold id={things.map(({ key }) => key).join()} title="Possible items" className={styles.oneOf}>
      <ul>
        {things.map((thing) => {
          const wearers = wearersOf(outcome, thing);
          return (
            <li key={thing.key}>
              <ThingLink thing={thing} />
              {wearers && <span className="muted">, {wearers}</span>}
            </li>
          );
        })}
      </ul>
    </KeptFold>
  );
}
