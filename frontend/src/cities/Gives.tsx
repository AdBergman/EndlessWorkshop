import type { Building } from "@/game/cityTypes";
import { EffectLines } from "@/game/GameText";
import { yieldsIn } from "@/game/helpsWith";
import { isOfUse, type Player } from "./cityList";
import { UnitsOnce } from "@/game/UnitsOnce";
import styles from "./CityInspector.module.css";

interface GivesProps {
  building: Pick<Building, "effects" | "givesUnits">;
  player: Player;
  /** The words for a building without lines. */
  nothing?: string;
}

/** All of its lines. Those that are lost on the faction are named as such. */
export function Gives({ building: { effects, givesUnits }, player, nothing = "Nothing" }: GivesProps) {
  const isUseful = ({ text, districts }: (typeof effects)[number]) => isOfUse(player, districts, yieldsIn(text));
  const useless = effects.filter((line) => !isUseful(line));
  return (
    <>
      <EffectLines effects={effects.filter(isUseful)} />
      {givesUnits.map((units) => (
        <p key={units.unit.key} className={styles.line}>
          <UnitsOnce {...units} />
        </p>
      ))}
      {effects.length + givesUnits.length === 0 && <p className="muted">{nothing}</p>}
      {useless.length > 0 && (
        <div className={styles.useless}>
          <EffectLines effects={useless} />
          of no use to the {player.faction?.name}
        </div>
      )}
    </>
  );
}
