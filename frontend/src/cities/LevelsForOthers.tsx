import type { LevelForOthers } from "./districtRules";
import { allOf, needInWords } from "./words";

/** Which levels others reach with this District beside them. It gives them no yield, so the lists of those do not have it. */
export const LevelsForOthers = ({ steps }: { steps: LevelForOthers[] }) =>
  steps.map((step, index) => {
    const names = allOf(step.of.map(({ name }) => name));
    const doubt = "the game's data does not say it";
    // The same level of others, for which it is certain, stands above.
    const isSaid = steps.slice(0, index).some((other) => !other.need.notConfirmed && inWords(other) === inWords(step));
    return (
      <p key={index}>
        {isSaid ? `Not certain for ${names}: ${doubt}` : `${inWords(step)}: ${names}${step.need.notConfirmed ? `. Not certain: ${doubt}` : ""}`}
      </p>
    );
  });

const inWords = ({ number, need }: LevelForOthers) => `Level ${number} requires ${needInWords(need)} beside it`;
