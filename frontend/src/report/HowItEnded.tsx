import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Loading } from "@/game/Answer";
import { useExtraOrFailure } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import type { WinningAnswer } from "@/game/winningTypes";
import type { Report } from "./readReport";

/** By what the game was won, and what else could have won it. The names are ours where we have one, and lead to Winning. */
export function HowItEnded({ report: { wonBy, waysToWin } }: { report: Report }) {
  const { answer, hasFailed } = useExtraOrFailure<WinningAnswer>("/winning");
  if (!answer && !hasFailed) return <Loading of="ways to win" />;
  return (
    <section>
      <h2>How it ended</h2>
      <p>
        Won by: {wonBy ? <Way word={wonBy} winning={answer} /> : <NotKnown />}.{" "}
        {wonBy === "VictoryPath" ? "The report does not say which path, nor who won." : "The report does not say who won."}
      </p>
      <p>
        Ways to win in this game:{" "}
        {waysToWin === null && <NotKnown />}
        {waysToWin?.length === 0 && "none were switched on"}
        {waysToWin?.map((word, index) => (
          <span key={word}>
            {index > 0 && ", "}
            <Way word={word} winning={answer} />
          </span>
        ))}
      </p>
    </section>
  );
}

/** The report has the end of the key: "TurnLimit". */
function Way({ word, winning }: { word: string; winning?: WinningAnswer }) {
  const all = [...(winning?.paths.flatMap(({ conditions }) => conditions.map(({ ref }) => ref)) ?? []), ...(winning?.otherWays ?? [])];
  const way = all.find(({ key }) => key === `EndGameConditionType${word}`);
  if (!way) return word.replace(/([a-z])([A-Z])/g, "$1 $2");
  return <Link to={addressOf({ kind: "victoryCondition", key: way.key, name: way.name })}>{way.name}</Link>;
}
