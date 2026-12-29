import type { CSSProperties } from "react";
import { factionColor } from "@/game/factionColor";
import type { QuestAnswer, QuestRoad, QuestStoryAnswer } from "@/game/questTypes";
import { anyOf } from "@/game/words";
import { useKept } from "@/parts/useKept";
import { chaptersOf, flatSteps, headsOf } from "./chapters";
import { StepLink } from "./StepLink";
import { EarlyEnds, Endings, Roads } from "./StoryMap";
import styles from "./WhatFollows.module.css";

/** What comes after each answer, under it. Where the roads never meet, first their chapters and their ends, and each step on a press. */
export function WhatFollows({ quest: { ref, meets }, story }: { quest: QuestAnswer; story: QuestStoryAnswer }) {
  const [isOpen, keep] = useKept("questRoads", isTrue);
  const step = flatSteps(story).find(({ quest }) => quest.key === ref.key);
  if (!step || step.roads.length === 0) return null;
  const { place, roads } = step;
  const heads = headsOf([...story.steps, ...story.afterFailure.flatMap(({ steps }) => steps)]);
  const steps = <Roads from={place} roads={roads} heads={heads} meets={!!meets} />;
  return (
    <section className={styles.follows} style={{ "--tone": factionColor(story.faction) } as CSSProperties} aria-labelledby="follows">
      <h2 id="follows">Effects by choice</h2>
      {meets ? (
        steps
      ) : (
        <>
          <p>These paths never meet again.</p>
          <div className={styles.ways} style={{ "--answers": roads.length } as CSSProperties}>
            {roads.map((road) => (
              <Way key={road.after.join()} road={road} roads={roads} />
            ))}
          </div>
          <details open={isOpen} onToggle={({ currentTarget: { open } }) => open !== isOpen && keep(() => open)}>
            <summary>Every step of these paths</summary>
            {steps}
          </details>
        </>
      )}
    </section>
  );
}

const isTrue = (kept: unknown) => kept === true;

/** A road that goes its own way to the end. */
const Way = ({ road, roads }: { road: QuestRoad; roads: QuestRoad[] }) => (
  <div>
    <h3>After {anyOf(road.after)}</h3>
    {road.steps.length === 0 && <p>The story ends here.</p>}
    <ol>
      {chaptersOf(road.steps).map(({ number, name, steps: [first] }) => (
        <li key={first.quest.key}>
          <StepLink stop={first}>{name}</StepLink> <span className="muted">chapter {number}</span>
        </li>
      ))}
    </ol>
    <EarlyEnds road={road} />
    <Endings road={road} roads={roads} />
  </div>
);
