import { NotKnown } from "@/game/NotKnown";
import type { Combat, VeterancyLevel } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import { atLevel, howLevelsAddUp } from "./veterancy";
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
              {levels.map(({ level, experience }) => {
                const then = atLevel(combat, level, levels);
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
          <small>Experience: what a level needs after the one before. {howLevelsAddUp}</small>
        </>
      ) : (
        <NotKnown />
      )}
    </details>
  );
}
