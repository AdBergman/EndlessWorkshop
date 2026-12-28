import type { Building } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines } from "@/game/GameText";
import { yieldsIn } from "@/game/helpsWith";
import { HowToGetIt } from "@/game/HowToGetIt";
import { Lore } from "@/game/Lore";
import type { Named } from "@/game/named";
import { InspectorSection } from "@/parts/Inspector";
import { isOfUse, sourcesFor, type Player } from "./cityList";
import { UnitsOnce } from "./UnitsOnce";
import { Difference } from "./Versions";
import { whenAndHowMany } from "./words";
import styles from "./CityInspector.module.css";

interface ImprovementInspectorProps {
  improvement: Building;
  improvements: Building[];
  player: Player;
  /** Said when it is not in the table beside it. */
  outsideFilters: boolean;
  onOpen: (building: Named) => void;
}

export function ImprovementInspector(props: ImprovementInspectorProps) {
  const { improvement, improvements, player, outsideFilters, onOpen } = props;
  const { ref, onlyFor, costs, lore } = improvement;
  const common = improvements.find((other) => other.ref.key === improvement.standsFor?.key);
  const versions = improvements.filter((other) => other.standsFor?.key === ref.key);
  return (
    <>
      <div className={styles.heading}>
        <h2>{ref.name}</h2>
        <small>
          {onlyFor.length === 1 && (
            <>
              <FactionDot faction={onlyFor[0]} />
              Only {onlyFor[0].name} ·{" "}
            </>
          )}
          {whenAndHowMany(improvement, player.faction)}
        </small>
        <p>{costs.length > 0 ? <Costs costs={costs} /> : "No price"}</p>
      </div>
      {outsideFilters && <small>Outside the current filters</small>}
      <InspectorSection title="Gives">
        <Gives building={improvement} player={player} />
        {common && (
          <p className={styles.difference}>
            <OtherVersion building={common} words="In place of the common one" onOpen={onOpen} />:{" "}
            <Difference version={improvement} common={common} />
          </p>
        )}
        {versions.map((version) => (
          <p key={version.ref.key} className={styles.difference}>
            <OtherVersion building={version} words={version.onlyFor.map((one) => one.name).join(", ")} onOpen={onOpen} />:{" "}
            <Difference version={version} common={improvement} />
          </p>
        ))}
      </InspectorSection>
      <WaysToUnlock building={improvement} player={player} />
      <Lore text={lore} />
    </>
  );
}

interface OtherVersionProps {
  building: Building;
  words: string;
  onOpen: (building: Named) => void;
}

const OtherVersion = ({ building, words, onOpen }: OtherVersionProps) => (
  <button className={styles.link} onClick={() => onOpen(building.ref)}>
    {words}
  </button>
);

/** All of its lines. Those that are lost on the faction are named as such. */
export function Gives({ building: { effects, givesUnits }, player }: { building: Building; player: Player }) {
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
      {effects.length + givesUnits.length === 0 && <p className="muted">The game names nothing.</p>}
      {useless.length > 0 && (
        <div className={styles.useless}>
          <EffectLines effects={useless} />
          of no use to the {player.faction?.name}
        </div>
      )}
    </>
  );
}

export function WaysToUnlock({ building, player: { faction } }: { building: Building; player: Player }) {
  const sources = sourcesFor(building, faction);
  if (sources.length > 0) return <HowToGetIt title="Unlocked by" thing={{ sources }} />;
  return (
    <InspectorSection title="Unlocked by">
      <p>Nothing: it is there from the start</p>
    </InspectorSection>
  );
}
