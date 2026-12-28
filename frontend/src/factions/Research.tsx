import type { BuildingRow, FactionTrait, MajorFactionAnswer, TechnologyRow } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { GrowingPrice } from "@/game/GrowingPrice";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { Opened } from "./Buildings";
import part from "./Part.module.css";
import tables from "./table.module.css";
import { fromScience, oneOfInWords, othersInWords, usualOf } from "./words";
import { Ways } from "./Ways";
import styles from "./Research.module.css";

interface ResearchProps {
  /** The id of the heading above it. */
  place: string;
  faction: MajorFactionAnswer;
  /** How many other factions there are. */
  others: number;
}

/** The technologies that only this faction has, by Era, and then the buildings that none of them opens. */
export function Research({ place, faction, others }: ResearchProps) {
  const { ref, technologies, traits } = faction;
  const eras = [...new Set(technologies.map(({ era = Infinity }) => era))].toSorted((a, b) => a - b);
  const buildings = notByResearch(faction);
  return (
    <>
      <p className={part.lead}>What only the {ref.name} have. Where other factions know a technology by the same name, it says so.</p>
      <table className={`${tables.table} ${styles.table}`} aria-labelledby={place}>
        <thead>
          <tr>
            <th scope="col">
              <span className="heard">Era</span>
            </th>
            <th scope="col">Technology</th>
            <th scope="col">It gives</th>
            <th scope="col">It opens</th>
          </tr>
        </thead>
        {eras.map((era) => {
          const ofEra = technologies.filter((technology) => (technology.era ?? Infinity) === era);
          const price = usualOf(ofEra.flatMap(({ lowestPrice }) => lowestPrice ?? []));
          return (
            <tbody key={era}>
              {ofEra.map((technology, index) => (
                <tr key={technology.ref.key}>
                  {index === 0 && (
                    <th scope="rowgroup" rowSpan={ofEra.length}>
                      {era === Infinity ? "No fixed Era" : `Era ${era}`}
                      {price !== undefined && <small>{fromScience(price)}</small>}
                    </th>
                  )}
                  <Technology
                    technology={technology}
                    technologies={technologies}
                    usualPrice={price}
                    traits={traits}
                    others={others}
                    buildings={[...faction.buildings, ...faction.sharedBuildings]}
                  />
                </tr>
              ))}
            </tbody>
          );
        })}
        {buildings.length > 0 && (
          <tbody>
            {buildings.map((building, index) => (
              <tr key={building.ref.key}>
                {index === 0 && (
                  <th scope="rowgroup" rowSpan={buildings.length}>
                    Not by research
                  </th>
                )}
                <th scope="row">
                  <strong>
                    <ThingLink thing={building.ref} />
                  </strong>
                  <small>
                    <GrowingPrice costs={building.costs} inOneLine />
                  </small>
                  <small>{building.sources.length > 0 ? <Ways sources={building.sources} traits={traits} /> : "From the start"}</small>
                  {building.forOthers && <small>{othersInWords(building.forOthers, others)}</small>}
                </th>
                <td data-label="Gives">{building.effects.length > 0 ? <EffectLines effects={building.effects} /> : <NotKnown />}</td>
                <td />
              </tr>
            ))}
          </tbody>
        )}
      </table>
    </>
  );
}

/** Buildings of its own that stand nowhere else on its page: no technology of its own opens them, and none of its people. */
function notByResearch({ buildings, technologies, populations }: MajorFactionAnswer): BuildingRow[] {
  const steps = populations.flatMap(({ collection }) => collection);
  const opened = new Set([...technologies, ...steps].flatMap(({ opens }) => opens.map(({ key }) => key)));
  return buildings.filter(({ ref }) => !opened.has(ref.key));
}

interface TechnologyProps {
  technology: TechnologyRow;
  /** All in the table. */
  technologies: TechnologyRow[];
  usualPrice?: number;
  traits: FactionTrait[];
  others: number;
  buildings: BuildingRow[];
}

function Technology({ technology, technologies, usualPrice, traits, others, buildings }: TechnologyProps) {
  const { ref, era, lowestPrice, effects, gives, opens, opensToo, forOthers, requires, excludes, sources } = technology;
  const oneOf = oneOfInWords(technology, technologies);
  const names = (some: Ref[]) => some.map(({ name }) => name).join(", ");
  const isKnown = traits.some(({ gives }) => gives.some(({ key }) => key === ref.key));
  return (
    <>
      <th scope="row">
        <strong>
          <ThingLink thing={ref} />
        </strong>
        {lowestPrice !== undefined && lowestPrice !== usualPrice && <small>{fromScience(lowestPrice)}</small>}
        {isKnown && <small>You start with it</small>}
        {!isKnown && sources.length > 0 && (
          <small>
            {era !== undefined && "Also: "}
            <Ways sources={sources} traits={traits} />
            {oneOf && `: ${oneOf}`}
          </small>
        )}
        {requires.length > 0 && <small>Prerequisite: {names(requires)}</small>}
        {excludes.length > 0 && <small>Exclusive with {names(excludes)}</small>}
        {forOthers && <small>{othersInWords(forOthers, others)}</small>}
      </th>
      <td data-label="Gives">
        {effects.length > 0 && <EffectLines effects={effects} />}
        {gives.map((gift, index) => (
          <p key={index}>
            <GiftName gift={gift} />
          </p>
        ))}
        {effects.length + gives.length + opens.length + opensToo.length === 0 && <NotKnown />}
      </td>
      <td data-label="Opens">{opens.length + opensToo.length > 0 && <Opened things={opens} names={opensToo} buildings={buildings} others={others} />}</td>
    </>
  );
}
