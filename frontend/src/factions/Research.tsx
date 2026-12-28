import { Fragment } from "react";
import type { BuildingRow, FactionTrait, MajorFactionAnswer, TechnologyRow } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { Source } from "@/game/types";
import { GiftName } from "@/technologies/OpensAndGives";
import { Opened } from "./Buildings";
import { PlaceLink } from "./PlaceLink";
import { buildingPrice, fromScience, othersInWords, usualOf } from "./words";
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
      <p className={styles.lead}>What only the {ref.name} have. Where other factions know a technology by the same name, it says so.</p>
      <table className={styles.table} aria-labelledby={place}>
        <thead>
          <tr>
            <th scope="col">
              <span className={styles.unseen}>Era</span>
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
                  <small>{buildingPrice(building)}</small>
                  {building.sources.length > 0 ? <Ways sources={building.sources} traits={traits} /> : <small>From the start</small>}
                </th>
                <td className={styles.gives}>{building.effects.length > 0 ? <EffectLines effects={building.effects} /> : <NotKnown />}</td>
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
  usualPrice?: number;
  traits: FactionTrait[];
  others: number;
  buildings: BuildingRow[];
}

function Technology({ technology, usualPrice, traits, others, buildings }: TechnologyProps) {
  const { ref, era, lowestPrice, effects, gives, opens, forOthers, sources } = technology;
  const isKnown = traits.some(({ gives }) => gives.some(({ key }) => key === ref.key));
  return (
    <>
      <th scope="row">
        <strong>
          <ThingLink thing={ref} />
        </strong>
        {lowestPrice !== undefined && lowestPrice !== usualPrice && <small>{fromScience(lowestPrice)}</small>}
        {isKnown && <small>You start with it</small>}
        {!isKnown && sources.length > 0 && <Ways sources={sources} traits={traits} isBesideResearch={era !== undefined} />}
        {forOthers && <small>{othersInWords(forOthers, others)}</small>}
      </th>
      <td className={styles.gives}>
        {effects.length > 0 && <EffectLines effects={effects} />}
        {gives.map((gift, index) => (
          <p key={index}>
            <GiftName gift={gift} />
          </p>
        ))}
        {effects.length + gives.length + opens.length === 0 && <NotKnown />}
      </td>
      <td className={styles.opens}>{opens.length > 0 && <Opened things={opens} buildings={buildings} />}</td>
    </>
  );
}

interface WaysProps {
  sources: Source[];
  /** Those of the faction. They stand on this page. */
  traits: FactionTrait[];
  isBesideResearch?: boolean;
}

/** "Quest New Dawn". Two quests of the same name are one way for a reader. */
function Ways({ sources, traits, isBesideResearch }: WaysProps) {
  const nameOf = ({ way, from, name = from?.name }: Source) => `${way} ${name}`;
  const once = sources.filter((source, index) => sources.findIndex((other) => nameOf(other) === nameOf(source)) === index);
  return (
    <small>
      {isBesideResearch && "Also: "}
      {once.map((source, index) => (
        <Fragment key={index}>
          {index > 0 && ", "}
          {wayOf(source)} <Name source={source} traits={traits} />
          {source.era && `, Era\u00a0${source.era}`}
          {source.sometimes && ", in some versions of it"}
          {source.opens === "research" && ", then it can be researched"}
        </Fragment>
      ))}
    </small>
  );
}

function Name({ source: { from, name }, traits }: { source: Source; traits: FactionTrait[] }) {
  if (!from) return name;
  if (traits.some(({ ref }) => ref.key === from.key)) return <PlaceLink id="traits">{from.name}</PlaceLink>;
  return <ThingLink thing={from} />;
}
