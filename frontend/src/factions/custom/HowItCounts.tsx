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
  const { points, affinities, rosters, battleAffinities, peoples, leaders, noQuests, forTheComputer } = answer;
  const price = (parts: { points: number }[]) => rangeOf(parts.map((part) => part.points));
  const givingBack = traitsOf(answer).filter((one) => one.points < 0).map(({ trait }) => trait.ref.name);
  return (
    <Explained id="custom" title="How a custom faction works">
      <Part title="Points">
        <p>
          A custom faction has {points} points. An affinity costs {price(affinities)}, Units {price(rosters)}, a Battle Affinity{" "}
          {price(battleAffinities)}. With one of each, {leftForTraits(answer)} points are left for traits.
        </p>
        <p>
          Only what you have chosen counts here: the faction that the game starts from has no Units and no Battle Affinity. The game's file does not
          say whether a faction can go without them.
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
          You choose one of {peoples.length} <Link to={contentsAddress({ kind: "population" })}>Populations</Link>. The game can refuse one with some
          traits, and its file does not say with which.
        </p>
        <p>You also choose a Leader. The file has no price and no effect for them:</p>
        {/* Some names have a comma. */}
        <ul>
          {leaders.map(({ name, faction }) => (
            <li key={name}>
              {name} {faction && <span className="muted">({faction.name})</span>}
            </li>
          ))}
        </ul>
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
