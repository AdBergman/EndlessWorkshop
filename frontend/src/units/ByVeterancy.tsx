import { NotKnown } from "@/game/NotKnown";
import type { Combat, VeterancyLevel } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import styles from "./ByVeterancy.module.css";

/** What a unit has in a fight at each level of veterancy. */
export function ByVeterancy({ combat, levels }: { combat: Combat; levels: VeterancyLevel[] | null }) {
  return (
    <details className={styles.veterancy}>
      <summary>By veterancy level</summary>
      {levels ? (
        <>
          <table aria-label="By veterancy level">
            <thead>
              <tr>
                {["Level", "Health", "Damage", "Defense", "Experience"].map((title) => (
                  <th key={title} scope="col">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {levels.map(({ level, experience }, index) => {
                const then = atLevel(combat, levels.slice(0, index + 1));
                return (
                  <tr key={level}>
                    <th scope="row">{level}</th>
                    <td>{then.health}</td>
                    <td>{damage(then)}</td>
                    <td>{then.defense}</td>
                    <td>{experience === null ? <NotKnown /> : `+${experience.toLocaleString("en")}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <small>
            Experience: what a level needs after the one before. The percents of the levels are added up here; the game's data does not say how
            the game combines and rounds them.
          </small>
        </>
      ) : (
        <NotKnown />
      )}
    </details>
  );
}

/** What each level adds counts from the values without veterancy, so all that was gained stands in one sum. */
function atLevel(combat: Combat, gained: VeterancyLevel[]): Combat {
  const sum = (gain: (level: VeterancyLevel) => number) => gained.reduce((total, level) => total + gain(level), 0);
  // Without the rests of a calculation with fractions, such as 51.74999.
  const raised = (value: number, percent: number) => Number(((value * (100 + percent)) / 100).toFixed(2));
  const damagePercent = sum((level) => level.damagePercent);
  return {
    ...combat,
    health: raised(combat.health, sum((level) => level.healthPercent)),
    damageMin: raised(combat.damageMin, damagePercent),
    damageMax: raised(combat.damageMax, damagePercent),
    defense: combat.defense + sum((level) => level.defense),
  };
}
