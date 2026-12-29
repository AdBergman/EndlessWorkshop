import { use } from "react";
import { isOfUse, type Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import type { Building } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { whoHas } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { yieldsIn } from "@/game/helpsWith";
import { listed } from "@/game/listed";
import type { Named } from "@/game/named";
import { Facts, ForModders, NameAlone, ValuesInFiles } from "@/game/Opened";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction, YieldKind } from "@/game/types";
import { RowSays, StandsAlone } from "@/parts/standsAlone";
import { phone, useMedia } from "@/parts/useMedia";
import { eraFactOf, forWhomOf, isForWhomInRow, isSourceInRow, limitOf, needsOf } from "./buildingFacts";
import { sourcesFor } from "./cityList";
import { different } from "./districtRules";
import { InPlan } from "./InPlan";
import { iconOf } from "./look";
import { Versions } from "./Versions";
import styles from "./details.module.css";

interface ImprovementDetailsProps {
  improvement: Building;
  improvements: Building[];
  factions: MajorFaction[];
  player: Player;
  helps?: YieldKind;
  plan?: OpenPlan;
  /** Its row is that of the common one, which says something else. */
  isVersionOfRow: boolean;
  outsideFilters: boolean;
  onOpen: (building: Named) => void;
}

/** What an improvement is, under its row. What it gives stands in the row, so here is only what the row leaves out. */
export function ImprovementDetails(props: ImprovementDetailsProps) {
  const { improvement, improvements, factions, player, helps, plan, isVersionOfRow, outsideFilters, onOpen } = props;
  const { ref, costs, effects, lore, onlyFor } = improvement;
  const isAlone = use(StandsAlone);
  const ofRow = use(RowSays);
  const rowSays = isVersionOfRow ? new Set<string>() : ofRow;
  const onPhone = useMedia(phone);
  // A phone has no room for it in most rows.
  const isUnlockInRow = !onPhone && isSourceInRow(improvement, player.faction, rowSays);
  const unlockedBy = sourcesFor(improvement, player.faction)[0]?.from;
  const common = improvements.find((other) => other.ref.key === improvement.standsFor?.key);
  const versions = improvements.filter((other) => other.standsFor?.key === ref.key);
  const goesWith = different(effects.flatMap((line) => line.districts)).filter(player.canHave);
  const wasted = effects.filter((line) => !isOfUse(player, line.districts, yieldsIn(line)));
  const link = (to: Named, words: string) => (
    <button className="link" onClick={() => onOpen(to)}>
      {words}
    </button>
  );
  return (
    <>
      <NameAlone name={ref.name} icon={iconOf(improvement, helps)} isOutside={outsideFilters} />
      <div className={styles.does}>
        {isVersionOfRow && <h3>{whoHas(onlyFor, factions)}</h3>}
        {isAlone || isVersionOfRow ? (
          <Gives building={improvement} player={player} />
        ) : (
          wasted.length > 0 && <Gives building={{ effects: wasted, givesUnits: [], onlyFor }} player={player} />
        )}
        {isAlone && <Versions of={improvement} versions={versions} />}
        {lore && (
          <p className={styles.lore}>
            <GameText text={lore} />
          </p>
        )}
        <ValuesInFiles thing={improvement} />
      </div>
      <div>
        {isUnlockInRow && plan && unlockedBy?.kind === "technology" && (
          // The row marks what is in a plan that there is.
          <InPlan technology={unlockedBy} plan={plan} isPlaceInRow={plan.isKept} />
        )}
        <Facts
          facts={[
            ["Price", !(rowSays.has("industry") && rowSays.has("resources")) && (costs.length > 0 ? <Costs costs={costs} /> : "None")],
            ...(isUnlockInRow ? [] : [needsOf({ building: improvement, faction: player.faction, plan })]),
            ...(isAlone ? [eraFactOf({ building: improvement }, player.faction)] : []),
            ...(isForWhomInRow(improvement, versions, player.faction, rowSays) ? [] : [forWhomOf(improvement, factions)]),
            ...(rowSays.has("limit") ? [] : [limitOf(improvement)]),
            ["In place of", common && link(common.ref, "The common version")],
            ["Other versions", versions.length > 0 && listed(versions.map((version) => link(version.ref, whoHas(version.onlyFor, factions))))],
            ["Districts", goesWith.length > 0 && listed(goesWith.map((district) => link(district, district.name)))],
          ]}
        />
        <ForModders thing={improvement} valuesAreApart />
      </div>
    </>
  );
}
