import type { BuildingRow, MajorFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import { numberInWords } from "@/game/words";
import { BuildingList, byEra } from "./ShortLists";
import { Ways } from "./Ways";
import { othersInWords } from "./words";
import styles from "./Buildings.module.css";

interface BuildingsProps {
  faction: MajorFactionAnswer;
  /** How many other factions there are. */
  others: number;
}

/** What it can build: what nobody else has, by Era, and the names of what others have too but come to in another way. */
export function Buildings({ faction, others }: BuildingsProps) {
  const { buildings, sharedBuildings } = faction;
  const eraOf = eraIn(faction);
  return (
    <>
      {buildings.length > 0 && (
        <section className={styles.group}>
          <h3>Only the {faction.ref.name} have these</h3>
          <BuildingList
            isInColumns
            rows={byEra(buildings, eraOf)}
            eraOf={eraOf}
            noteOf={(building) => (
              <>
                {eraOf(building) === undefined && (
                  <small>
                    <HowToGet building={building} faction={faction} />
                  </small>
                )}
                {building.forOthers && <small>{othersInWords(building.forOthers, others)}</small>}
              </>
            )}
          />
        </section>
      )}
      {sharedBuildings.length > 0 && (
        <section className={styles.group}>
          <h3>Others have these too</h3>
          <p>
            <Names things={sharedBuildings.map(({ ref }) => ref)} />
          </p>
        </section>
      )}
    </>
  );
}

type HowItComes = Pick<MajorFactionAnswer, "technologies" | "populations" | "traits">;

const opens =
  (building: BuildingRow) =>
  ({ opens }: { opens: { key: string }[] }) =>
    opens.some(({ key }) => key === building.ref.key);

/** That of the technology that opens it. One that comes from a quest has none, and so its building has none. */
const eraIn =
  ({ technologies }: HowItComes) =>
  (building: BuildingRow) => {
    const technology = technologies.find(opens(building));
    return technology ? technology.era : building.era;
  };

/** Without an Era: by a technology that has none either, by enough of its own people, or in any other way. */
function HowToGet({ building, faction: { technologies, populations, traits } }: { building: BuildingRow; faction: HowItComes }) {
  const technology = technologies.find(opens(building));
  if (technology) {
    return (
      <>
        With <ThingLink thing={technology.ref} />
      </>
    );
  }
  for (const people of populations) {
    const step = people.collection.find(opens(building));
    if (step) return `With ${numberInWords(step.at)} ${people.ref.name}`;
  }
  return building.sources.length > 0 ? <Ways sources={building.sources} traits={traits} /> : "From the start";
}
