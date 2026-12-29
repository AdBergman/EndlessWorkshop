import { Fragment, use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { GameText } from "@/game/GameText";
import { iconOfThing } from "@/game/icons";
import { joinAlike } from "@/game/joinedLines";
import { LinesInRow } from "@/game/LinesInRow";
import type { Outcome, QuestAmount } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine, Kind, Ref, Text } from "@/game/types";
import { allOf, turns } from "@/game/words";
import { capitalized } from "@/parts/capitalized";
import { CanGet } from "./canGet";
import type { Reward } from "./gives";
import { useRewardsEra } from "./rewardsEra";
import { taskInWords } from "./tasks";
import { amountInWords, conditionOf, decidedBy, numberOf, plain, valueInEra, wearersOf, withoutLinks } from "./words";
import styles from "./Outcomes.module.css";

/** What kind of thing it is, and what the game says or leaves out: the least of what an answer brings. */
const Quiet = ({ children }: { children: ReactNode }) => <span className="muted">{children}</span>;

/** What comes or who, and after it what kind of thing that is, where and for how long. */
interface Told {
  what: ReactNode;
  /** `what` is a sentence or lines of its own, and the rest stands below. */
  isLines?: boolean;
  besides?: ReactNode[];
  /** What the thing does, on lines of its own below. */
  does?: ReactNode;
  /** What the empire no longer has, on lines of its own below. */
  gone?: ReactNode;
}

const kindsOpened: Partial<Record<Kind, string>> = {
  district: "District, can be built",
  factionAction: "Faction power, can be used",
  improvement: "Improvement, can be built",
};

/** How a line says it. */
interface Saying {
  era?: number;
  /** What decides an amount, unless that stands below already. */
  decided: (amount: QuestAmount) => string | undefined;
  nameOf: (thing: Ref) => ReactNode;
  asRead: (text: Text) => Text;
}

function tell(outcome: Outcome, { era, decided, nameOf, asRead }: Saying): Told {
  const { sort, things, names, amount, level, where, does, text } = outcome;
  const name = things.length > 0 ? nameOf(things[0]) : names.at(0);
  const lines =
    does.length > 0 ? (
      <LinesInRow effects={joinAlike(does.map((line) => lineOf(outcome, { ...line, text: asRead(line.text) })))} />
    ) : (
      text && (
        <span className={styles.sentence}>
          <GameText text={asRead(text)} />
        </span>
      )
    );
  const mood = moodOf(outcome);
  /** First its name, and below it what it does. Without a name that is all there is to say. */
  const withLines = (...besides: ReactNode[]): Told => {
    if (!lines) return { what: name, besides };
    return name ? { what: <>{name}{mood && ` ${mood}`}</>, besides, does: lines } : { what: lines, isLines: true, besides: [mood, ...besides] };
  };
  const much = amount && amountInWords(amount, era);
  const atLevel = level && [`level ${numberOf(level, era)}`, decided(level)].filter(Boolean).join(" ");
  const inPlace = where && `in ${where}`;
  const onIt = where && `${where.startsWith("all your Cities") ? "in" : "on"} ${where}`;
  const forIt = where && `for ${where}`;

  switch (sort) {
    case "amount":
      return {
        what: (
          <>
            <span className={styles.together}>
              <GameText text={[{ icon: iconOfThing(things[0]) }]} /> {much}
            </span>{" "}
            {name}
          </>
        ),
        besides: [amount && decided(amount), inPlace],
      };
    case "population":
      return {
        what: (
          <>
            {much} {name}
            {!/ Population$/.test(things[0]?.name ?? "") && " Population"}
          </>
        ),
        besides: [!name && "which one: Not known", inPlace],
      };
    case "status":
      return withLines(lasts(outcome), onIt);
    case "statusEnds":
    case "unitAbilityEnds":
      return { what: <>{name ?? "A status"} ends</>, besides: [onIt], gone: lines && <>No longer: {lines}</> };
    case "trait":
      return withLines(<Quiet>Trait</Quiet>, "permanent", outcome.counts && <>victory path: {nameOf(outcome.counts)}</>);
    case "empireEffect":
    case "priceChange":
      return { what: lines, isLines: true, besides: [mood, onIt] };
    case "equipment":
      if (outcome.oneOf) return { what: `One of ${things.length} pieces of equipment` };
      return withLines(<Quiet>Equipment</Quiet>, wearersOf(outcome, things[0]));
    case "technology":
      return withLines(<Quiet>Technology</Quiet>);
    case "unlock":
      // The lines of a Unit are its Health and Damage. They stand on its own page.
      return things[0]?.kind === "unit" ? { what: <>{name} can be built</> } : withLines(kindsOpened[things[0]?.kind]);
    case "councilSeat":
      return { what: name, besides: ["unlocked in the Council"] };
    case "stance":
      return { what: <>Your stance becomes {name}</> };
    case "leader":
      return { what: <>{name} leads your empire</> };
    case "army": {
      const many = amount?.value ?? 1;
      const units = unitsOf(outcome, nameOf);
      const isOne = many === 1 && things.length + (outcome.more ?? 0) <= 1;
      return {
        what: many > 1 ? <>{many} armies join you, each with {units}</> : <>{units} {isOne ? "joins" : "join"} you</>,
        besides: [atLevel, where && `${level ? "" : "and "}${isOne ? "appears" : "appear"} at ${where}`],
      };
    }
    case "enemyArmy":
      return { what: <>An enemy army appears: {unitsOf(outcome, nameOf)}</>, besides: [atLevel, where && `at ${where}`] };
    case "otherArmy":
      return {
        what: <>An army appears: {unitsOf(outcome, nameOf)}</>,
        besides: [atLevel, where && `at ${where}`, "whose side it takes: Not known"],
      };
    case "unitJoins":
      return { what: "1 Unit joins", besides: [where] };
    case "unitAbility":
      return withLines(where ? `for ${where} Units` : "for all your Units");
    case "heroJoins":
      return { what: <>{name ?? where ?? "A Hero"} joins you</>, besides: [(name ?? where) && "as a Hero", atLevel] };
    case "heroLevel":
      return { what: `${much} Hero level`, besides: [forIt ?? "for all your Heroes", "with its Hero Point"] };
    case "heroTrait":
      return withLines(`Trait of ${where ?? "a Hero"}`);
    case "experience":
      return { what: `${much} Experience`, besides: [forIt] };
    case "notableJoins":
      return { ...withLines(<Quiet>Notable</Quiet>), does: lines && <>In the Council: {lines}</> };
    case "notableLost":
      return {
        what: <>You lose {name || startsWithAName(where) ? "the Notable " : ""}{name ?? where ?? "a Notable"} permanently</>,
        gone: lines && <>Lost with it, in the Council: {lines}</>,
      };
    case "councilorLost":
      return { what: `${capitalized(where ?? "a councilor")} loses the seat` };
    case "unitDies":
      return { what: `1 Unit ${where ? `of ${where} ` : ""}dies` };
    case "health":
      // What is healed is not Health on top, as "+100" would say.
      return { what: outcome.gain && amount ? `${amountInWords(amount, era, plain)} Health refilled` : `${much} Health`, besides: [forIt] };
    case "settlement":
      return { what: "A new Camp or City", besides: [where && `at ${where}`] };
    case "tileSterile":
      return { what: `${capitalized(where ?? "a tile")} becomes sterile` };
    case "pacification":
      return { what: `Pacifies ${where}` };
    case "vision":
      return { what: `You see ${where}` };
  }
}

/** Where the file names one: "Eudi'emil", and not "the old Notable". */
const startsWithAName = (where = "") => /^\p{Lu}/u.test(where);

/** What is a loss as a whole says so once. In all else a line that takes something is a loss among gains, and says it itself. */
function lineOf({ gain, mixed }: Outcome, line: EffectLine): EffectLine {
  if (line.change?.how !== "takes" || (gain === false && !mixed)) return { ...line, change: undefined };
  return { ...line, text: [...line.text, { text: " (negative)" }] };
}

/** What is good or bad only as a whole says which. Its lines alone would not. */
function moodOf({ gain, mixed }: Outcome): string | undefined {
  if (mixed) return gain === undefined ? "(positive and negative)" : `(mostly ${gain ? "positive" : "negative"})`;
  return gain === false ? "(negative)" : undefined;
}

const lasts = ({ turns: amount, forGood }: Outcome) => (amount ? turns(amount) : forGood && "permanent");

/** "Chosen, 2 × Feeder and 1 Unit that the game picks". */
function unitsOf({ things, names, more }: Outcome, nameOf: (thing: Ref) => ReactNode): ReactNode {
  const kinds = [...new Map(things.map((unit) => [unit.key, unit])).values()];
  const parts: ReactNode[] = [
    ...names,
    ...kinds.map((unit) => {
      const many = things.filter(({ key }) => key === unit.key).length;
      return many > 1 ? <>{many} × {nameOf(unit)}</> : nameOf(unit);
    }),
    ...(more ? [`${more} ${more === 1 ? "Unit" : "Units"} that the game picks`] : []),
  ];
  return parts.map((part, index) => (
    <span key={index}>
      {index > 0 && ", "}
      {part}
    </span>
  ));
}

/** Its condition can leave a faction out. */
const isFor = ({ onlyIf }: Outcome, faction: Ref) =>
  !onlyIf || onlyIf.factions.length === 0 || onlyIf.factions.some(({ key }) => key === faction.key) !== !!onlyIf.not;

interface OutcomeLineProps extends Reward {
  /** The answer that brings it. */
  before?: string;
  /** Whose story it is: its page has what a stance changes. */
  faction?: Ref;
  /** Only words, where a press anywhere opens the quest. */
  isPlain?: boolean;
  /** All that an amount can be stands below the line. */
  isListed?: true;
}

/** One thing that an answer brings, and last what has to hold for it. A loss has its minus or its word. */
export function OutcomeLine({ outcome, when, isHidden, notWith = [], before, faction, isPlain, isListed }: OutcomeLineProps) {
  const [era] = useRewardsEra();
  const nameOf = (thing: Ref) => (isPlain ? thing.name : <ThingLink thing={thing} />);
  const told = tell(outcome, {
    era,
    decided: (amount) => (isListed && valueInEra(amount, era) === undefined ? undefined : decidedBy(amount, era)),
    nameOf,
    asRead: isPlain ? withoutLinks : (text) => text,
  });
  const { sort, things, opens, moreLines, atStart, noUseFor = [] } = outcome;
  const canGet = use(CanGet);
  const withoutUse = noUseFor.filter((faction) => canGet(faction) && isFor(outcome, faction));
  const more = moreLines && things[0]?.kind !== "unit" && `${moreLines} more ${moreLines === 1 ? "effect" : "effects"}`;
  const besides = [
    ...(told.besides ?? []),
    !told.does && more,
    opens.length > 0 && <>unlocks {allNames(opens, nameOf)}</>,
    atStart && "as soon as the quest begins",
    withoutUse.length > 0 && `does nothing for the ${allOf(withoutUse.map(({ name }) => name))}`,
    sort === "stance" && faction && <Link to={`${addressOf(faction)}#actions`}>effects</Link>,
    isHidden && "though the game does not tell you",
    when?.replace(/^(If|Sometimes)/, (word) => word.toLowerCase()),
    conditionOf(outcome),
  ].filter(Boolean);
  const Besides = told.isLines ? "div" : "span";
  return (
    <div className={styles.outcome}>
      {before && `${before}: `}
      <span className={styles.what}>{told.what}</span>
      {told.isLines || goesOn(besides.at(0)) ? " " : ", "}
      <Besides>
        {besides.map((part, index) => (
          <Fragment key={index}>
            {index > 0 && ", "}
            {part}
          </Fragment>
        ))}
      </Besides>
      {told.does && (
        <div className={styles.what}>
          {told.does}
          {more && <div>{more}</div>}
        </div>
      )}
      {told.gone && <div>{told.gone}</div>}
      {notWith.length > 0 && (
        <div>
          You do not get it with the objective “{notWith.map(taskInWords).join("” or “")}”.
          {notWith.some(({ slip }) => slip) && " Probably a bug in the game."}
        </div>
      )}
    </div>
  );
}

/** "Archer joins you at your capital", but "Archer joins you, level 3". */
const goesOn = (words: ReactNode) => !words || (typeof words === "string" && /^(?:and|as|at|for|if|in|instead|on|unlocked) |^\(/.test(words));

/** What happens as well, and the game does not show it. `before` is "Also" where more stands above it. */
export const Hidden = ({ rewards, before, ...props }: { rewards: Reward[] } & Omit<OutcomeLineProps, keyof Reward>) =>
  rewards.length > 0 && (
    <div className={styles.hidden}>
      <Quiet>{before ? `${before}, though the` : "The"} game does not tell you:</Quiet>
      {rewards.map((reward, index) => (
        <OutcomeLine key={index} {...reward} {...props} />
      ))}
    </div>
  );

const allNames = (things: Ref[], nameOf: (thing: Ref) => ReactNode) =>
  things.map((thing, index) => (
    <span key={thing.key}>
      {index > 0 && ", "}
      {nameOf(thing)}
    </span>
  ));

/** All that an amount can be: "Era 1 to 6: 75 / 150 / 275". */
export function AllValues({ amount }: { amount?: QuestAmount }) {
  const [era] = useRewardsEra();
  const by = amount?.by;
  if (!by) return null;
  const last = by.from + by.values.length - 1;
  const isNow = (index: number) => by.count === "era" && by.values[index] === valueInEra({ by }, era);
  return (
    <small className={styles.all}>
      {by.count === "era" ? `Era ${by.from} to ${last}: ` : `After ${by.from} to ${last} Tidefalls: `}
      {by.values.map((value, index) => (
        <span key={index}>
          {index > 0 && " / "}
          {isNow(index) ? <strong>{plain(value)}</strong> : plain(value)}
        </span>
      ))}
    </small>
  );
}
