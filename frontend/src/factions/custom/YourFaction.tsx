import { useEffect, useRef, useState } from "react";
import { changed, useAddress } from "@/app/useAddress";
import { usePopup } from "@/app/usePopup";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import { copyText } from "@/parts/copyText";
import { LinkNews } from "@/parts/LinkNews";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import {
  chosenIn,
  conflictsIn,
  costOf,
  goneFrom,
  isLikeTheGames,
  leftInWords,
  NOTHING_CHOSEN,
  oneOfTheseIsMissing,
  theGames,
  type OwnFaction,
} from "./ownFaction";
import { pointsInWords, rangeOf } from "./words";
import styles from "./YourFaction.module.css";

interface YourFactionProps {
  answer: CustomFactionAnswer;
  own: OwnFaction;
}

/** Beside the title, and later with what is chosen: takes what a faction of the game begins with. */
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

/** Says beside the sum why the parts cannot stay as they are, in few words: the line has little room. All of it stands with them. */
export function ToSortOut({ answer, own }: YourFactionProps) {
  const { params } = useAddress();
  const all = [
    ...goneFrom(params, own).map(() => "Part of the link is gone"),
    ...(oneOfTheseIsMissing(answer, own).length > 0 ? ["One trait still to choose"] : []),
    ...conflictsIn(own).map(() => "One part does not fit"),
  ];
  return <small role="status" className={styles.toSortOut}>{all.length > 1 ? `${all.length} things to sort out` : all}</small>;
}

/** Opens what a player has chosen. */
export function YourParts({ answer, own }: YourFactionProps) {
  // The traits are ticked beside it, one after the other.
  const { button, popup, isOpen, toggle } = usePopup({ letsPressThrough: true });
  return (
    <div className={styles.chosen}>
      <button ref={button} aria-expanded={isOpen} onClick={toggle}>
        Your parts
      </button>
      <section ref={popup} aria-label="Your own faction" hidden={!isOpen} className={styles.panel}>
        {isOpen && <Chosen answer={answer} own={own} />}
      </section>
    </div>
  );
}

/** What each part costs, what cannot be together, and what can be done with all of it. */
function Chosen({ answer, own }: YourFactionProps) {
  const { params, adjust, go } = useAddress();
  const [copied, setCopied] = useState<{ link: string; isDone: boolean }>();
  const { affinity, units, battleAffinity, people } = own;
  const cost = costOf(answer, own);
  const missing = oneOfTheseIsMissing(answer, own);
  // The address has it all, so nothing has to be saved.
  const link = window.location.origin + changed("/factions?view=custom", chosenIn(params));
  // What was said is about the faction as it was.
  const isSaid = copied?.link === link;
  const show = params.get("show");
  const toggle = (value: string) => adjust({ show: show === value ? null : value });
  return (
    <>
      <ul className={styles.news}>
        {goneFrom(params, own).map((words) => (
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
      </ul>
      <ul className={styles.costs}>
        <Cost of="Affinity" name={affinity?.faction.name} chosen={affinity} all={answer.affinities} />
        <Cost of="Units" name={units?.ref.name} chosen={units} all={answer.rosters} />
        <Cost of="Battle Affinity" name={battleAffinity?.trait.ref.name} chosen={battleAffinity} all={answer.battleAffinities} />
        <Cost of="Population" name={people?.ref.name} chosen={people} all={answer.peoples} />
        <li>
          <span>Traits</span>
          <span>{cost.givenBack < 0 && cost.givenBack !== cost.traits && `of which ${pointsInWords(cost.givenBack)}`}</span>
          <b>{pointsInWords(cost.traits)}</b>
        </li>
      </ul>
      {/* Nobody has seen the game count. */}
      <small>By our count.</small>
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
        <StartAs answer={answer} own={own} />
        <LinkNews link={isSaid && !copied.isDone ? link : undefined} label="Link to this faction">
          {isSaid && (copied.isDone ? "Link copied. Later changes need a new link." : "Your browser did not copy the link, so here it is.")}
        </LinkNews>
      </div>
    </>
  );
}

interface CostProps {
  /** What it is. */
  of: string;
  /** Of what the player has chosen. */
  name?: string;
  chosen?: { points: number };
  /** What a player can choose from. */
  all: { points: number }[];
}

/** What is not chosen says what it will cost, and is not in the sum. */
const Cost = ({ of, name, chosen, all }: CostProps) => (
  <li>
    <span>{of}</span>
    <span className={name ? undefined : "muted"}>{name ?? `not chosen, ${rangeOf(all.map(({ points }) => points))} points`}</span>
    <b>{chosen && pointsInWords(chosen.points)}</b>
  </li>
);

/** The game's own faction can come to more than a player has. */
export function MoreThanAPlayerHas({ answer, own }: YourFactionProps) {
  const cost = costOf(answer, own);
  if (!isLikeTheGames(answer, own) || cost.left >= 0) return null;
  return (
    <p className={styles.theirs}>
      The game's own {own.affinity?.faction.name} come to {cost.used} by this count. Whether the game counts the same way is not known.
    </p>
  );
}

/**
 * The sum again, at the upper edge, as soon as the title line with it has gone by. It lies over the table and takes no room, or the rows
 * would jump when it comes.
 */
export function SumInView({ answer, own }: YourFactionProps) {
  const line = useRef<HTMLDivElement>(null);
  const [isBelow, setBelow] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) => setBelow(!isIntersecting && boundingClientRect.top < 0));
    observer.observe(line.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div ref={line} />
      {isBelow && (
        <div className={styles.inView}>
          <div>
            <p>
              <strong>{leftInWords(costOf(answer, own))}</strong> <ToSortOut answer={answer} own={own} />
            </p>
            <YourParts answer={answer} own={own} />
          </div>
        </div>
      )}
    </>
  );
}
