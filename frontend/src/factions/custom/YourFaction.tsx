import { useAddress } from "@/app/useAddress";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import { PickedBar } from "@/parts/PickedBar";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import { conflictsIn, costOf, goneFrom, isLikeTheGames, oneOfTheseIsMissing, taking, traitsLike, usedInWords, type OwnFaction } from "./ownFaction";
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
  const { affinities } = answer;
  const { affinity, traits } = own;
  const cost = costOf(answer, own);
  const missing = oneOfTheseIsMissing(answer, own);
  const isLike = isLikeTheGames(answer, own);
  const onlyFitting = params.get("show") === "fitting";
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
          Start as{" "}
          <Choice
            label="Start as"
            all="a faction"
            options={affinities.map(({ faction }) => ({ value: faction.key, name: faction.name }))}
            value={isLike && affinity ? affinity.faction.key : ""}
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
            <strong>{usedInWords(cost)}</strong>, if the game counts them all
          </p>
          {isLike && cost.left < 0 && (
            <p>
              The game's own {affinity?.faction.name} come to {cost.used} by this count. Whether the game counts the same way is not known.
            </p>
          )}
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
          <label className={styles.filter}>
            <input type="checkbox" checked={onlyFitting} onChange={() => adjust({ show: onlyFitting ? null : "fitting" })} /> Only what fits, by our
            count
          </label>
        </>
      )}
    </section>
  );
}

/** Stays at the lower edge while a player goes through the traits. */
export function SumBar({ answer, own }: YourFactionProps) {
  const { params, adjust, go } = useAddress();
  if (!hasBegun(own)) return null;
  const { used } = costOf(answer, own);
  const isMine = params.get("show") === "mine";
  return (
    <PickedBar label="Points of your own faction" words={`${pointsInWords(used)} of ${answer.points} by our count`}>
      <button className={styles.mine} aria-pressed={isMine} onClick={() => adjust({ show: isMine ? null : "mine" })}>
        Mine {own.traits.length}
      </button>
      {/* A step of its own: Back brings it all back. */}
      <button onClick={() => thenToCount(() => void go({ affinity: null, take: null, show: null }))}>Clear</button>
    </PickedBar>
  );
}
