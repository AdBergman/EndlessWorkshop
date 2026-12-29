import type { ReactNode } from "react";
import { isTakenAway } from "@/game/buildings/forPlayer";
import type { District, DistrictLevel } from "@/game/cityTypes";
import { forWhom, theFactions, useFactions } from "@/game/forWhom";
import { EffectLines, GameLine } from "@/game/GameText";
import { isFor } from "@/game/isFor";
import { Facts } from "@/game/Opened";
import type { MajorFaction } from "@/game/types";
import { Change } from "./Change";
import { levelsOf, perLevel } from "./districtRules";
import { needInWords } from "./words";
import styles from "./details.module.css";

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
    .flatMap(({ atHigherLevels }) => (atHigherLevels ? [atHigherLevels] : []))
    .map((text, index) => (
      <div key={index}>
        <GameLine text={text} />
      </div>
    ));
  const needs = levels.flatMap((level) => level.needs.filter((need) => isFor(need, faction)));
  // Where none of them is sure, the sentence under them says enough.
  const marksDoubt = !needs.every(({ notConfirmed }) => notConfirmed);
  const isOnce = more.length > 0 && levels.length > 1;
  const rows: [string, ReactNode][] = levels.map((level) => [
    `Level ${level.number}`,
    <>
      {givenAt(level.number)}
      {!isOnce && more}
      <EffectLines effects={level.adds} />
      <Needed level={level} district={district} faction={faction} marksDoubt={marksDoubt} />
    </>,
  ]);
  return (
    <>
      <Facts facts={[["Level 1", amounts.length > 0 && givenAt(1)], ["Level 2 or higher", isOnce && more], ...rows]} />
      {needs.some(({ notConfirmed }) => notConfirmed) && <p className={styles.ofAll}>{district.doubt}</p>}
    </>
  );
}

interface NeededProps {
  level: DistrictLevel;
  district: District;
  faction?: MajorFaction;
  /** Says beside each that is not sure that it is not. */
  marksDoubt: boolean;
}

/** "Requires 4 Districts beside it", and for whom, where that is not everybody who has the District. */
function Needed({ level: { name, needs }, district, faction, marksDoubt }: NeededProps) {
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
            {need.notConfirmed && marksDoubt && ": not certain"}
          </div>
        );
      })}
      {name && name !== ref.name && <div className="muted">Becomes {name}</div>}
    </>
  );
}
