import { useState } from "react";
import { changed, useAddress } from "@/app/useAddress";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import { copyText } from "@/parts/copyText";
import { LinkNews } from "@/parts/LinkNews";
import bar from "@/parts/PickedBar.module.css";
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

/** Beside the title: takes what a faction of the game begins with. */
export function StartAs({ answer, own }: YourFactionProps) {
  const { go } = useAddress();
  const { affinity } = own;
  return (
    <span className={styles.start}>
      Start as{" "}
      <Choice
        label="Start as"
        all="a faction"
        options={answer.affinities.map(({ faction }) => ({ value: faction.key, name: faction.name }))}
        value={affinity && isLikeTheGames(answer, own) ? affinity.faction.key : ""}
        // A step of its own, so that Back brings back what a player had ticked.
        onChange={(key) => key && void go({ ...theGames(answer, key), show: null })}
      />
    </span>
  );
}

/** Stays at the lower edge while a player goes through the table: what the own faction costs, and what of it cannot be together. */
export function YourFaction({ answer, own }: YourFactionProps) {
  const { params, adjust, go } = useAddress();
  const [copied, setCopied] = useState<{ link: string; isDone: boolean }>();
  const { affinity, units, battleAffinity, traits } = own;
  const gone = goneFrom(params, own);
  const hasBegun = !!(affinity ?? units ?? battleAffinity) || traits.length > 0;
  if (!hasBegun && gone.length === 0) return null;
  const cost = costOf(answer, own);
  const missing = oneOfTheseIsMissing(answer, own);
  // The address has it all, so nothing has to be saved.
  const link = window.location.origin + changed("/factions?view=custom", chosenIn(params));
  // What was said is about the faction as it was.
  const isSaid = copied?.link === link;
  const show = params.get("show");
  const toggle = (value: string) => adjust({ show: show === value ? null : value });
  return (
    <section aria-label="Your own faction" className={`${bar.bar} ${styles.bar}`}>
      <strong aria-live="polite">{usedInWords(cost)}</strong>
      <ul className={styles.costs}>
        <Cost of="Affinity" name={affinity?.faction.name} points={affinity?.points} />
        <Cost of="Units" name={units?.ref.name} points={cost.units} />
        <Cost of="Battle Affinity" name={battleAffinity?.trait.ref.name} points={cost.battleAffinity} />
        <li>
          Traits <b>{pointsInWords(cost.traits)}</b>
          {cost.givenBack < 0 && cost.givenBack !== cost.traits && `, of which ${pointsInWords(cost.givenBack)}`}
        </li>
        {/* Nobody has seen the game count. */}
        <li>by our count</li>
      </ul>
      <div className={styles.buttons}>
        <button aria-pressed={show === "mine"} onClick={() => toggle("mine")}>
          Mine
        </button>
        <button aria-pressed={show === "fitting"} onClick={() => toggle("fitting")}>
          What fits
        </button>
        <button onClick={async () => setCopied({ link, isDone: await copyText(Promise.resolve(link)) })}>Copy link</button>
        {/* A step of its own: Back brings it all back. */}
        <button onClick={() => thenToCount(() => void go({ ...NOTHING_CHOSEN, show: null }))}>Clear</button>
      </div>
      <LinkNews link={isSaid && !copied.isDone ? link : undefined} label="Link to this faction">
        {isSaid && (copied.isDone ? "Link copied. Later changes need a new link." : "Your browser did not copy the link, so here it is.")}
      </LinkNews>
      <ul className={styles.news}>
        {gone.map((words) => (
          <li key={words}>{words}</li>
        ))}
        {missing.length > 0 && (
          <li>
            Choose one: <Names things={missing} />
          </li>
        )}
        {conflictsIn(own).map(({ words, without }) => (
          <li key={words}>
            {words} <button onClick={() => thenToCount(() => adjust(without))}>Take it out</button>
          </li>
        ))}
        {isLikeTheGames(answer, own) && cost.left < 0 && (
          <li>
            The game's own {affinity?.faction.name} come to {cost.used} by this count. Whether the game counts the same way is not known.
          </li>
        )}
      </ul>
    </section>
  );
}

interface CostProps {
  /** What it is. */
  of: string;
  /** Of what the player has chosen. */
  name?: string;
  /** Units and a Battle Affinity count before they are chosen. */
  points?: number;
}

const Cost = ({ of, name = "not chosen", points }: CostProps) => (
  <li>
    {of} <span className={styles.name}>{name}</span> {points !== undefined && <b>{pointsInWords(points)}</b>}
  </li>
);
