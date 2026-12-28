import { readAmount, useMyGame } from "@/game/myGame";
import { nextEra } from "@/game/plan/plan";
import type { EraStart } from "@/game/technologyTypes";
import { TypedInput } from "@/parts/Toolbar";
import styles from "./EraLine.module.css";

/** How many technologies the reader has by now. Kept with My game, and used on this page only. */
export function MyAmount({ eras }: { eras: EraStart[] }) {
  const [{ technologies }, change] = useMyGame();
  const next = technologies && nextEra(technologies, eras);
  return (
    <span>
      <label className={styles.amount}>
        I have
        <TypedInput
          type="number"
          min={1}
          value={technologies?.toString() ?? ""}
          onChange={(text) => change((before) => ({ ...before, technologies: readAmount(text) }))}
        />
        technologies
      </label>
      {next && ` · ${next.missing} more until Era ${next.era}`}
    </span>
  );
}
