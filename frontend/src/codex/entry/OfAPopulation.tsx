import type { People } from "@/game/codexTypes";
import { theFactions } from "@/game/forWhom";
import { EffectLines } from "@/game/GameText";
import { Names } from "@/game/Names";
import { bonusesStay, eatsInWords, otherMealsInWords, workInWords } from "@/game/populationWords";
import { Part } from "./Part";
import styles from "./rows.module.css";

/** What a population needs: a player asks this of every one that a City could have. */
export function WhatTheyNeed({ people: { of: people, baseFoodCost, otherMeals } }: { people: People }) {
  const costs = baseFoodCost !== undefined && `Base food cost: ${baseFoodCost}${people.eats ? ` ${people.eats.of.name}` : ""}.`;
  return <p className="muted">{[`${eatsInWords(people)}.`, costs, workInWords([people]), otherMealsInWords(otherMeals)].filter(Boolean).join(" ")}</p>;
}

/** What the empire gets for having so many of them, and the number for the factions that need another one. */
export function WhatEnoughOfThemBring({ people: { of: people } }: { people: People }) {
  if (people.collection.length === 0) return null;
  return (
    <Part title="What enough of them bring" note={`The numbers count your whole empire. ${bonusesStay}`}>
      <ul className={styles.rows}>
        {people.collection.map(({ number, at, exceptions, opens, effects }) => (
          <li key={number}>
            <div>
              With <strong>{at}</strong>
              {exceptions.length > 0 && <small>{exceptions.map((other) => `${theFactions(other.factions)}: ${other.at}`).join(", ")}</small>}
            </div>
            <div>
              {opens.length > 0 && (
                <p>
                  Opens <Names things={opens} />
                </p>
              )}
              {effects.length > 0 && <EffectLines effects={effects} />}
            </div>
          </li>
        ))}
      </ul>
    </Part>
  );
}
