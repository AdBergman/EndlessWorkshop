import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Loading } from "@/game/Answer";
import { useExtraOrFailure } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import type { WinningAnswer } from "@/game/winningTypes";
import { Facts, OpenedList } from "@/parts/Opened";
import { EmpireLabel } from "./EmpireLabel";
import type { EmpireName } from "./empires";
import type { Report } from "./readReport";

/** By what the game was won, and what else could have won it. The names are ours where we have one, and lead to Victory. */
export function HowItEnded({ report: { wonBy, waysToWin, topScore }, names }: { report: Report; names: Map<number, EmpireName> }) {
  const { answer, hasFailed } = useExtraOrFailure<WinningAnswer>("/winning");
  if (!answer && !hasFailed) return <Loading of="victory conditions" />;
  const best = topScore === null ? undefined : names.get(topScore);
  return (
    <section>
      <h2>Result</h2>
      <Facts
        facts={[
          [
            "Victory",
            <>
              {wonBy ? <Way word={wonBy} winning={answer} /> : <NotKnown />}{" "}
              <small>{wonBy === "VictoryPath" ? "The report does not say which path or who won." : "The report does not say who won."}</small>
            </>,
          ],
          ["Top score", best && <EmpireLabel empire={best} />],
          [
            "Victory conditions",
            waysToWin === null ? (
              <NotKnown />
            ) : waysToWin.length === 0 ? (
              "None were switched on"
            ) : (
              <OpenedList>
                {waysToWin.map((word) => (
                  <li key={word}>
                    <Way word={word} winning={answer} />
                  </li>
                ))}
              </OpenedList>
            ),
          ],
        ]}
      />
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
