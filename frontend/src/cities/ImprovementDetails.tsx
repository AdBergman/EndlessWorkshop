import type { Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import type { Building } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { whoHas } from "@/game/forWhom";
import { Lore } from "@/game/Lore";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { OpenedList, OpenedSection } from "@/parts/Opened";
import { BuildingHeading } from "./BuildingHeading";
import { versionsOf } from "./cityList";
import { different } from "./districtRules";
import { Difference } from "./Versions";
import { WaysToUnlock } from "./WaysToUnlock";
import styles from "./CityDetails.module.css";

interface ImprovementDetailsProps {
  improvement: Building;
  improvements: Building[];
  factions: MajorFaction[];
  player: Player;
  plan?: OpenPlan;
  /** Said when it is not in the table beside it. */
  outsideFilters: boolean;
  onOpen: (building: Named) => void;
}

export function ImprovementDetails(props: ImprovementDetailsProps) {
  const { improvement, improvements, factions, player, plan, outsideFilters, onOpen } = props;
  const { ref, costs, effects, lore } = improvement;
  const common = improvements.find((other) => other.ref.key === improvement.standsFor?.key);
  const versions = improvements.filter((other) => other.standsFor?.key === ref.key);
  const goesWith = different(effects.flatMap((line) => line.districts)).filter(player.canHave);
  return (
    <>
      <BuildingHeading
        entry={{ building: improvement, versions: versionsOf(improvement, improvements) }}
        factions={factions}
        faction={player.faction}
      >
        <p>{costs.length > 0 ? <Costs costs={costs} /> : "No price"}</p>
      </BuildingHeading>
      {outsideFilters && <small>Outside the current filters</small>}
      <OpenedSection title="Gives">
        <Gives building={improvement} player={player} />
        {common && (
          <p className={styles.difference}>
            <OtherVersion building={common} words="In place of the common one" onOpen={onOpen} />:{" "}
            <Difference version={improvement} common={common} />
          </p>
        )}
        {versions.map((version) => (
          <p key={version.ref.key} className={styles.difference}>
            <OtherVersion building={version} words={whoHas(version.onlyFor, factions)} onOpen={onOpen} />:{" "}
            <Difference version={version} common={improvement} />
          </p>
        ))}
      </OpenedSection>
      <WaysToUnlock building={improvement} faction={player.faction} plan={plan} />
      {goesWith.length > 0 && (
        <OpenedSection title="Goes with">
          <OpenedList>
            {goesWith.map((district) => (
              <li key={district.key}>
                <button className={styles.link} onClick={() => onOpen(district)}>
                  {district.name}
                </button>
              </li>
            ))}
          </OpenedList>
        </OpenedSection>
      )}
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
