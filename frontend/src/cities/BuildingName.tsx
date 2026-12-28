import { GameText } from "@/game/GameText";
import type { Named } from "@/game/named";
import type { MajorFaction, YieldKind } from "@/game/types";
import { RowName } from "@/parts/RowName";
import type { Entry } from "./cityList";
import { isLevel2Doubtful, levelsOf } from "./districtRules";
import { iconOf } from "./look";
import { OnlyFor } from "./OnlyFor";
import { notForInWords, oncePer, otherErasInWords } from "./words";

interface BuildingNameProps {
  entry: Entry;
  factions: MajorFaction[];
  faction?: MajorFaction;
  helps?: YieldKind;
  onOpen: (building: Named) => void;
}

/** The picture and the name, and under it what a player has to know before anything else, one fact a line. */
export function BuildingName({ entry: { building, versions, district }, factions, faction, helps, onOpen }: BuildingNameProps) {
  const notes = [
    // Special places are easily missed, and then the District cannot be built.
    ...(district?.placement ?? []).map(({ text, byGame }) => byGame && text && <GameText text={text} />),
    building.onlyFor.length === 1 && <OnlyFor building={building} />,
    // Few Districts have a limit of their own.
    district && building.limit && `Once per ${oncePer(building)}`,
    notForInWords(building, versions, factions, faction),
    ...otherErasInWords(building, faction),
    district && building.standsFor && `In place of ${building.standsFor.name}`,
    district && levelsOf(district, faction).length === 0 && "Stays at level 1",
    district && isLevel2Doubtful(district, faction) && "Level 2 not certain",
  ];
  return <RowName name={building.ref.name} icon={iconOf(building, helps)} note={notes} onOpen={() => onOpen(building.ref)} />;
}
