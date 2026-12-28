import type { LevelForOthers } from "./districtRules";
import { allOf, needInWords } from "./words";
import styles from "./CityInspector.module.css";

/** Which levels others reach with this District beside them. It gives them no yield, so the lists of those do not have it. */
export const LevelsForOthers = ({ steps }: { steps: LevelForOthers[] }) =>
  steps.map(({ number, need, of }, index) => (
    <p key={index} className={styles.rule}>
      Level {number} with {needInWords(need)} beside it: {allOf(of.map(({ name }) => name))}
      {need.notConfirmed && ". Not certain, the game's data does not say it"}
    </p>
  ));
