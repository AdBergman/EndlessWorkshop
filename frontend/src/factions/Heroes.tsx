import type { MajorFactionAnswer } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import { Ways } from "./Ways";
import styles from "./Heroes.module.css";

export function Heroes({ faction: { ref: own, heroes } }: { faction: MajorFactionAnswer }) {
  return (
    <ul className={styles.heroes}>
      {heroes.map(({ ref, heroClass, faction, sources }) => (
        <li key={ref.key} className={styles.hero}>
          <strong>
            <ThingLink thing={ref} />
          </strong>{" "}
          <span className="muted">
            {heroClass}
            {faction && faction.key !== own.key && (
              <>
                {" · "}a Hero of the {faction.name}
                {" · "}
                <Ways sources={sources} />
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
