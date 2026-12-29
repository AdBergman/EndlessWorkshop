import { Fragment } from "react";
import { Link } from "react-router-dom";
import type { ExplainedRef, MajorFactionAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import type { Text } from "@/game/types";
import { allOf, textInWords } from "@/game/words";
import { Rows } from "./Rows";
import { inShort } from "./words";
import styles from "./FactionTexts.module.css";

/** The faction in a word, large, and what else the game says there. The list of all factions knows it too, so it is there first. */
export function Summary({ text }: { text: Text }) {
  const [beginning, rest] = inShort(text);
  return (
    <div className={styles.summary}>
      <p>
        <GameText text={beginning} />
      </p>
      {rest.length > 0 && (
        <p>
          <GameText text={rest} />
        </p>
      )}
    </div>
  );
}

/** The cards of the game's own introduction, and what it says about factions of this kind. */
export const HowItPlays = ({ faction: { howItPlays, archetype, archetypeText } }: { faction: MajorFactionAnswer }) => (
  <div className={styles.cards}>
    {[...howItPlays, { title: archetype, text: archetypeText }].map(({ title, text }, index) => (
      // A card can have the name of its kind of faction.
      <section key={index}>
        <h3>{title}</h3>
        <p>
          <GameText text={text} />
        </p>
      </section>
    ))}
  </div>
);

/** Things of the game that have no page of their own, with what the game says about them. */
export const Explained = ({ things }: { things: ExplainedRef[] }) => (
  <Rows rows={things.map(({ ref, text }) => ({ title: ref.name, content: text && <GameText text={text} /> }))} />
);

/** Its quests by name only, because how they go on is not told here, and then where the faction comes from. */
export function StoryOf({ faction }: { faction: MajorFactionAnswer }) {
  const { ref, story } = faction;
  const { chapters, sideQuests, starts } = story;
  const isByChoice = chapters.some(({ steps }) => steps.some((quests) => quests.length > 1));
  const rows = [
    ...chapters.map(({ number, steps }) => ({
      title: `Chapter ${number}`,
      content: steps.map((quests, index) => (
        <Fragment key={index}>
          {index > 0 && ", then "}
          <Names things={quests} between=" or " />
        </Fragment>
      )),
    })),
    ...(sideQuests.length > 0 ? [{ title: "Side quests", content: <Names things={sideQuests} /> }] : []),
  ];
  return (
    <>
      <p className={styles.lead}>
        {starts.length > 0 && (
          <>The first choice comes {allOf(starts.map(({ speed, turn }) => `${turn ? `on turn ${turn}` : "with the first City"} at ${speed} speed`))}. </>
        )}
        {isByChoice && "Where a chapter names two quests, your choices decide which one comes. "}
        <Link to={`/quests?faction=${encodeURIComponent(ref.key)}`}>All steps, choices and rewards</Link>
      </p>
      <Rows rows={rows} />
      <Lore faction={faction} />
    </>
  );
}

const Lore = ({ faction: { leader, quote, introduction, lore } }: { faction: MajorFactionAnswer }) => (
  <div id="lore" tabIndex={-1} className={styles.lore}>
    <p>“{quote}”</p>
    <p>
      <GameText text={introduction} />
    </p>
    {/* The game has the same text in both places for one of the factions. */}
    {textInWords(lore) !== textInWords(introduction) && (
      <p>
        <GameText text={lore} />
      </p>
    )}
    <small>Leader: {leader}</small>
  </div>
);
