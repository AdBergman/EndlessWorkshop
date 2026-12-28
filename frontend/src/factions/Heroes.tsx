import type { HeroRow } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import styles from "./Heroes.module.css";

export function Heroes({ heroes }: { heroes: HeroRow[] }) {
  return (
    <ul className={styles.heroes}>
      {heroes.map(({ ref, heroClass }) => (
        <li key={ref.key} className={styles.hero}>
          <ThingLink thing={ref} /> <span className="muted">{heroClass}</span>
        </li>
      ))}
    </ul>
  );
}
