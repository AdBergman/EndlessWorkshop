import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import { Amounts } from "@/game/AboutAmounts";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { allOf } from "@/game/words";
import { Explained, Part } from "@/parts/HowItWorks";
import { leftForTraits, rangeOf, traitsOf } from "./words";

/** Under the table: what holds for every faction that a player puts together. */
export function HowItCounts({ answer }: { answer: CustomFactionAnswer }) {
  const { points, affinities, rosters, battleAffinities, populations, noQuests, forTheComputer } = answer;
  const price = (parts: { points: number }[]) => rangeOf(parts.map((part) => part.points));
  const givingBack = traitsOf(answer).filter((one) => one.points < 0).map(({ trait }) => trait.ref.name);
  return (
    <Explained id="custom" title="How a custom faction works">
      <Part title="Points">
        <p>
          A custom faction has {points} points. An affinity costs {price(affinities)}, Units {price(rosters)}, a Battle Affinity{" "}
          {price(battleAffinities)}. If the game counts them all, {leftForTraits(answer)} points are left for traits. Not yet seen in the game.
        </p>
        <p>
          A drawback costs points too.
          {givingBack.length > 0 && ` Only ${allOf(givingBack)} gives points back.`}
        </p>
      </Part>
      <Part title="What an affinity does not bring">
        <p>The traits of its faction. You buy them one by one.</p>
      </Part>
      <Part title="Population and Leader">
        <p>
          You choose one of {populations.count} <Link to={contentsAddress({ kind: "population" })}>Populations</Link>
          {populations.points === 0 ? ", and none costs a point." : `, for up to ${populations.points} points.`} You also choose a Leader.
        </p>
      </Part>
      {noQuests && (
        <Part title="Quests">
          <p>
            <GameText text={noQuests} />
          </p>
        </Part>
      )}
      <Amounts things={traitsOf(answer).map(({ trait }) => trait)} />
      <Part title="For the computer">
        <p>
          {forTheComputer.length} more traits say how the computer plays a faction: <Names things={forTheComputer} />.
        </p>
      </Part>
    </Explained>
  );
}
