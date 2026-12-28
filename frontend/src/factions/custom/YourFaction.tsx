import { useState, type ComponentProps } from "react";
import { changed, useAddress } from "@/app/useAddress";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import { copyText } from "@/parts/copyText";
import { LinkNews } from "@/parts/LinkNews";
import { PickedBar } from "@/parts/PickedBar";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import {
  chosenIn,
  conflictsIn,
  costOf,
  goneFrom,
  isLikeTheGames,
  NOTHING_CHOSEN,
  oneOfTheseIsMissing,
  theGames,
  usedInWords,
  type OwnFaction,
} from "./ownFaction";
import { pointsInWords } from "./words";
import styles from "./YourFaction.module.css";

interface YourFactionProps {
  answer: CustomFactionAnswer;
  own: OwnFaction;
}

const hasBegun = ({ affinity, units, battleAffinity, traits }: OwnFaction) => !!(affinity ?? units ?? battleAffinity) || traits.length > 0;

/** What a player chooses beside the traits, what all of it costs, and what of it cannot be together. */
export function YourFaction({ answer, own }: YourFactionProps) {
  const { params, adjust, go } = useAddress();
  const { affinities, rosters, battleAffinities } = answer;
  const { affinity, units, battleAffinity } = own;
  const cost = costOf(answer, own);
  const missing = oneOfTheseIsMissing(answer, own);
  const isLike = isLikeTheGames(answer, own);
  const onlyFitting = params.get("show") === "fitting";
  return (
    <section className={styles.own} aria-label="Your own faction">
      <div className={styles.line}>
        <Field
          label="Affinity"
          all="Choose one"
          options={affinities.map(({ faction, points }) => ({ value: faction.key, name: `${faction.name}, ${pointsInWords(points)}` }))}
          value={affinity?.faction.key ?? ""}
          onChange={(key) => adjust({ affinity: key })}
        />
        <Field
          label="Units"
          all="Choose some"
          options={rosters.map(({ ref, faction, points }) => ({ value: faction.key, name: `${faction.name}: ${ref.name}, ${pointsInWords(points)}` }))}
          value={units?.faction.key ?? ""}
          onChange={(key) => adjust({ units: key })}
        />
        <Field
          label="Battle Affinity"
          all="Choose one"
          // Whether a player can choose one that a quest gives is Not known.
          options={battleAffinities.flatMap(({ trait, faction, points }) =>
            faction ? { value: faction.key, name: `${faction.name}: ${trait.ref.name}, ${pointsInWords(points)}` } : [],
          )}
          value={battleAffinity?.faction?.key ?? ""}
          onChange={(key) => adjust({ battle: key })}
        />
        <Field
          label="Start as"
          all="a faction"
          options={affinities.map(({ faction }) => ({ value: faction.key, name: faction.name }))}
          value={isLike && affinity ? affinity.faction.key : ""}
          // A step of its own, so that Back brings back what a player had ticked.
          onChange={(key) => key && void go({ ...theGames(answer, key), show: null })}
        />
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
          {conflictsIn(own).map(({ words, without }) => (
            <p key={words} className={styles.conflict}>
              {words}{" "}
              <button onClick={() => thenToCount(() => adjust(without))}>Take it out</button>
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

const Field = (choice: ComponentProps<typeof Choice>) => (
  <span>
    {choice.label} <Choice {...choice} />
  </span>
);

/** Stays at the lower edge while a player goes through the traits. */
export function SumBar({ answer, own }: YourFactionProps) {
  const { params, adjust, go } = useAddress();
  const [copied, setCopied] = useState<{ link: string; isDone: boolean }>();
  if (!hasBegun(own)) return null;
  const { used } = costOf(answer, own);
  const isMine = params.get("show") === "mine";
  // The address has it all, so nothing has to be saved.
  const link = window.location.origin + changed("/factions?view=custom", chosenIn(params));
  // What was said is about the faction as it was.
  const isSaid = copied?.link === link;
  return (
    <PickedBar
      label="Points of your own faction"
      words={`${pointsInWords(used)} of ${answer.points} by our count`}
      news={
        <LinkNews link={isSaid && !copied.isDone ? link : undefined} label="Link to this faction">
          {isSaid && (copied.isDone ? "Link copied. Later changes need a new link." : "Your browser did not copy the link, so here it is.")}
        </LinkNews>
      }
    >
      <button className={styles.button} aria-pressed={isMine} onClick={() => adjust({ show: isMine ? null : "mine" })}>
        Mine {own.traits.length}
      </button>
      <button className={styles.button} onClick={async () => setCopied({ link, isDone: await copyText(Promise.resolve(link)) })}>
        Copy link
      </button>
      {/* A step of its own: Back brings it all back. */}
      <button className={styles.button} onClick={() => thenToCount(() => void go({ ...NOTHING_CHOSEN, show: null }))}>
        Clear
      </button>
    </PickedBar>
  );
}
