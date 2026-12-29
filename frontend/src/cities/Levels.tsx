import type { ReactNode } from "react";
import { isTakenAway } from "@/game/buildings/forPlayer";
import type { District, DistrictLevel } from "@/game/cityTypes";
import { forWhom, theFactions, useFactions } from "@/game/forWhom";
import { EffectLines, GameText } from "@/game/GameText";
import { isFor } from "@/game/isFor";
import type { MajorFaction } from "@/game/types";
import { Facts } from "@/parts/Opened";
import { Change } from "./Change";
import { levelsOf, perLevel } from "./districtRules";
import { needInWords } from "./words";

/** Level by level what a District gives then, worked out, and what it needs for it. Undefined faction: what every faction needs. */
export function Levels({ district, faction }: { district: District; faction?: MajorFaction }) {
  const levels = levelsOf(district, faction);
  if (levels.length === 0) return <p>Level 1 only</p>;
  const { amounts } = perLevel(district.building);
  const givenAt = (number: number) =>
    amounts.map(({ of, amount }) => (
      <div key={of}>
        <Change line={{ of, amount: amount * number, text: [] }} />
      </div>
    ));
  const more = district.building.effects
    .filter((line) => !isTakenAway(line, faction))
    .flatMap(({ atHigherLevels }) => (atHigherLevels ? [atHigherLevels] : []));
  const rows: [string, ReactNode][] = levels.map((level) => [
    `Level ${level.number}`,
    <>
      {givenAt(level.number)}
      {more.map((text, index) => (
        <div key={index}>
          <GameText text={text} />
        </div>
      ))}
      <EffectLines effects={level.adds} />
      <Needed level={level} district={district} faction={faction} />
    </>,
  ]);
  return <Facts facts={amounts.length > 0 ? [["Level 1", givenAt(1)], ...rows] : rows} />;
}

/** "Requires 4 Districts beside it", and for whom, where that is not everybody who has the District. */
function Needed({ level: { name, needs }, district, faction }: { level: DistrictLevel; district: District; faction?: MajorFaction }) {
  const { ref, onlyFor } = district.building;
  const factions = useFactions(needs);
  const own = needs.filter((need) => isFor(need, faction));
  return (
    <>
      {own.map((need, index) => {
        const isForSome = !faction && need.onlyFor.length > 0 && need.onlyFor.length !== onlyFor.length;
        return (
          <div key={index}>
            Requires {needInWords(need)} beside it
            {isForSome && own.length > 1 && index > 0 && `, for ${theFactions(need.onlyFor)}`}
            {isForSome && own.length === 1 && `, ${forWhom(need.onlyFor, factions)}`}
            {need.notConfirmed && ": not certain, the game's data does not say it"}
          </div>
        );
      })}
      {name && name !== ref.name && <div className="muted">Becomes {name}</div>}
    </>
  );
}
