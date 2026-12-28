import { useAddress } from "@/app/useAddress";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import { PickedBar } from "@/parts/PickedBar";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { conflictsIn, costOf, goneFrom, oneOfTheseIsMissing, taking, traitsLike, usedInWords, type OwnFaction } from "./ownFaction";
import { pointsInWords } from "./words";
import styles from "./YourFaction.module.css";

interface YourFactionProps {
  answer: CustomFactionAnswer;
  own: OwnFaction;
}

const hasBegun = ({ affinity, traits }: OwnFaction) => !!affinity || traits.length > 0;

/** The affinity, what all of it costs, and what of it cannot be together. */
export function YourFaction({ answer, own }: YourFactionProps) {
  const { params, adjust, go } = useAddress();
  const onPhone = useMedia(phone);
  const { affinities } = answer;
  const { affinity, traits } = own;
  const cost = costOf(answer, own);
  const missing = oneOfTheseIsMissing(answer, own);
  const show = params.get("show");
  const onShow = (what: string) => adjust({ show: show === what ? null : what });
  return (
    <section className={styles.own} aria-label="Your own faction">
      <div className={styles.line}>
        <span>
          Affinity{" "}
          <Choice
            label="Affinity"
            all="Choose one"
            options={affinities.map(({ faction, points }) => ({ value: faction.key, name: `${faction.name}, ${pointsInWords(points)}` }))}
            value={affinity?.faction.key ?? ""}
            onChange={(key) => adjust({ affinity: key })}
          />
        </span>
        <span>
          Start with the traits of{" "}
          <Choice
            label="Start with the traits of"
            all="a faction"
            options={affinities.map(({ faction }) => ({ value: faction.key, name: faction.name }))}
            value={affinity && taking(traits) === taking(traitsLike(answer, affinity)) ? affinity.faction.key : ""}
            onChange={(key) => {
              const like = affinities.find(({ faction }) => faction.key === key);
              // A step of its own, so that Back brings back what a player had ticked.
              if (like) go({ affinity: key, take: taking(traitsLike(answer, like)), show: null });
            }}
          />
        </span>
      </div>
      {goneFrom(params, own).map((words) => (
        <p key={words}>{words}</p>
      ))}
      {hasBegun(own) && (
        <>
          <p>
            Affinity {affinity ? pointsInWords(affinity.points) : "not chosen"} · Units {pointsInWords(cost.units)} · Battle Affinity{" "}
            {pointsInWords(cost.battleAffinity)} · Traits {pointsInWords(cost.traits)}
            {cost.givenBack < 0 && cost.givenBack !== cost.traits && `, of which ${pointsInWords(cost.givenBack)}`} —{" "}
            <strong className={cost.left < 0 ? styles.tooMany : undefined} aria-live={onPhone ? undefined : "polite"}>
              {usedInWords(cost)}
            </strong>
            , if the game counts them all
          </p>
          {missing.length > 0 && (
            <p>
              Choose one: <Names things={missing} />
            </p>
          )}
          {conflictsIn(own).map(({ choice, words }) => (
            <p key={words} className={styles.conflict}>
              {words}{" "}
              <button onClick={() => thenToCount(() => adjust({ take: taking(traits.filter((one) => one !== choice)) }))}>Take it out</button>
            </p>
          ))}
          <div className={styles.line}>
            <label>
              <input type="checkbox" checked={show === "fitting"} onChange={() => onShow("fitting")} /> Only what I can still take
            </label>
            {!onPhone && (
              <>
                <label>
                  <input type="checkbox" checked={show === "mine"} onChange={() => onShow("mine")} /> Only mine ({traits.length})
                </label>
                <Clear />
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/** On a phone the sum stays in view, under the traits. */
export function SumBar({ answer, own }: YourFactionProps) {
  const { params, adjust } = useAddress();
  const onPhone = useMedia(phone);
  if (!onPhone || !hasBegun(own)) return null;
  const isMine = params.get("show") === "mine";
  return (
    <PickedBar label="Points of your own faction" words={usedInWords(costOf(answer, own))}>
      <button className={styles.mine} aria-pressed={isMine} onClick={() => adjust({ show: isMine ? null : "mine" })}>
        Mine {own.traits.length}
      </button>
      <Clear />
    </PickedBar>
  );
}

/** A step of its own: Back brings it all back. */
function Clear() {
  const { go } = useAddress();
  return <button onClick={() => thenToCount(() => void go({ affinity: null, take: null, show: null }))}>Clear</button>;
}
