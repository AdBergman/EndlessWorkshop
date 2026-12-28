import { PlaceLink } from "@/app/PlaceLink";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { WinningAnswer } from "@/game/winningTypes";
import { Heading } from "./Heading";
import { capital, inWords } from "./winning";
import styles from "./Paths.module.css";

export function OtherWays({ winning: { paths, otherWays, sharedVictory, speeds } }: { winning: WinningAnswer }) {
  const asked = [...paths.flatMap(({ conditions }) => conditions), ...otherWays];
  const asksForInfluence = asked.some(({ text }) => text?.some((piece) => piece.text?.includes("Influence")));
  const normal = speeds.find(({ prices }) => prices === 1);
  return (
    <section>
      <Heading id="other-ways">{capital(inWords(otherWays.length))} other ways</Heading>
      <div className={styles.cards}>
        {otherWays.map(({ key, name, text, atTheLastTurn }) => (
          <article key={key} className={styles.card}>
            <h3 id={`condition-${key}`} tabIndex={-1}>
              {name}
            </h3>
            <p>{text ? <GameText text={text} /> : <NotKnown />}</p>
            {atTheLastTurn && (
              <>
                <p className={styles.turns}>
                  <span className="muted">Last turn</span>
                  {speeds.map((speed) => (
                    <span key={speed.key}>
                      <strong>{speed.lastTurn}</strong> <span className="muted">{speed.name}</span>
                    </span>
                  ))}
                </p>
                <small>
                  How the score is counted: <NotKnown />
                </small>
              </>
            )}
          </article>
        ))}
      </div>
      <div className={styles.below}>
        {!asksForInfluence && <p>There is no victory by Influence: none of these ways to win asks for it.</p>}
        {sharedVictory && (
          <p>
            With a <ThingLink thing={sharedVictory} /> Treaty your partners win too, but not in these {inWords(otherWays.length)} ways.
          </p>
        )}
        {normal && (
          <p>
            An empire is out of the game when it has no Capital for {normal.turnsWithoutCapital} turns, or loses its last Army before its first
            City, and when it has no Dust and still loses some for {normal.turnsWithoutDust} turns. That is at Normal speed.{" "}
            <PlaceLink id="speed">Other speeds</PlaceLink>
          </p>
        )}
      </div>
    </section>
  );
}
