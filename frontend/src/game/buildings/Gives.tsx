import type { Building } from "@/game/cityTypes";
import { EffectLines } from "@/game/GameText";
import { yieldsIn } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { UnitsOnce } from "@/game/UnitsOnce";
import { isOfUse, isTakenAway, type Player } from "./forPlayer";
import styles from "./lines.module.css";

interface GivesProps {
  building: Pick<Building, "effects" | "givesUnits" | "onlyFor">;
  player: Player;
  /** The words for a building without lines. */
  nothing?: string;
}

/** All of its lines but those that a trait of the faction takes away. Those that are lost on the faction are named as such. */
export function Gives({ building, player, nothing = "Nothing" }: GivesProps) {
  const { givesUnits } = building;
  const effects = building.effects.filter((line) => !isTakenAway(line, player.faction));
  const isUseful = (line: (typeof effects)[number]) => isOfUse(player, line.districts, yieldsIn(line));
  const useless = effects.filter((line) => !isUseful(line));
  return (
    <>
      <EffectLines effects={effects.filter(isUseful)} />
      {givesUnits.map((units) => (
        <p key={units.unit.key} className={styles.units}>
          <UnitsOnce {...units} />
        </p>
      ))}
      {effects.length + givesUnits.length === 0 && <p className="muted">{nothing}</p>}
      {useless.length > 0 && (
        <div className={styles.useless}>
          <EffectLines effects={useless} />
          {/* Of what is not for the faction at all, its heading says so. */}
          {isFor(building, player.faction) && `of no use to the ${player.faction?.name}`}
        </div>
      )}
    </>
  );
}
