import type { ExplainedRef, MajorFactionAnswer, Story } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "./Names";
import styles from "./FactionTexts.module.css";
import rows from "./rows.module.css";

export function HowItPlays({ cards }: { cards: MajorFactionAnswer["howItPlays"] }) {
  return (
    <div className={styles.cards}>
      {cards.map(({ title, text }) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>
            <GameText text={text} />
          </p>
        </div>
      ))}
    </div>
  );
}

/** Things of the game that have no page of their own, with what the game says about them. */
export function Explained({ things }: { things: ExplainedRef[] }) {
  return (
    <dl className={rows.rows}>
      {things.map(({ ref, text }) => (
        <div key={ref.key}>
          <dt>{ref.name}</dt>
          <dd>{text && <GameText text={text} />}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Names only: how it goes on is not told. */
export function StoryOf({ story: { chapters, sideQuests } }: { story: Story }) {
  return (
    <>
      <ol className={styles.story}>
        {chapters.map(({ number, quests }) => (
          <li key={number}>
            <strong>{number}</strong> <Names things={quests} between=" or " />
          </li>
        ))}
        {sideQuests.length > 0 && (
          <li>
            <strong>Beside it</strong> <Names things={sideQuests} />
          </li>
        )}
      </ol>
      {chapters.some(({ quests }) => quests.length > 1) && (
        <small>Where a chapter has several quests, your choices decide which one comes.</small>
      )}
    </>
  );
}

export function Lore({ faction: { leader, introduction, lore } }: { faction: MajorFactionAnswer }) {
  return (
    <div className={styles.lore}>
      <p>
        <GameText text={introduction} />
      </p>
      <p>
        <GameText text={lore} />
      </p>
      <small>Leader: {leader}</small>
    </div>
  );
}
