import type { CitiesAnswer, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { EffectLines } from "@/game/GameText";
import { Lore } from "@/game/Lore";
import type { Named } from "@/game/named";
import type { EffectLine, Ref } from "@/game/types";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import type { Player } from "./cityList";
import { Gives } from "./Gives";
import { PaysFor } from "./PaysFor";
import { boosterOf } from "./resourceList";
import { priceInDust } from "./words";
import styles from "./CityInspector.module.css";

interface ResourceInspectorProps {
  resource: Resource;
  answer: CitiesAnswer;
  player: Player;
  /** Said when it does not pass them. */
  /** How the price of the market becomes what a player pays and gets, unless it is said beside the inspector. */
  trading?: string;
  outsideFilters: boolean;
  onOpen: (thing: Named) => void;
}

export function ResourceInspector({ resource, answer, player, trading, outsideFilters, onOpen }: ResourceInspectorProps) {
  const { ref, group, text, marketPrice, booster, extractor, givenBy, usedBy } = resource;
  const { improvements, districts, resourceRules } = answer;
  const buildings = [...improvements, ...districts.map(({ building }) => building)];
  return (
    <>
      <div className={styles.heading}>
        <h2>{ref.name}</h2>
        <small>{group === "strategic" ? "Strategic resource" : "Luxury resource"}</small>
      </div>
      {outsideFilters && <small>Outside the current filters</small>}

      {booster.length > 0 && (
        <InspectorSection title="As a Resource Booster">
          <Gives building={boosterOf(resource)} player={player} />
          {resourceRules.booster && <p className={styles.rule}>{resourceRules.booster}</p>}
        </InspectorSection>
      )}

      <InspectorSection title="Who makes it">
        {extractor && (
          <>
            <p className={styles.line}>
              <strong>{extractor.ref.name}</strong> · <Costs costs={extractor.costs} />
            </p>
            <EffectLines effects={extractor.effects} />
          </>
        )}
        <InspectorList>
          {givenBy.map((giver) => (
            <li key={giver.key}>
              <button className={styles.link} onClick={() => onOpen(giver)}>
                {giver.name}
              </button>
              <EffectLines effects={linesAbout(ref, buildings.find((building) => building.ref.key === giver.key)?.effects)} />
            </li>
          ))}
        </InspectorList>
        {!extractor && givenBy.length === 0 && <p className="muted">Nothing in the current game data</p>}
      </InspectorSection>

      <InspectorSection title="Marketplace">
        {marketPrice ? (
          <>
            {marketPrice.atStock.length > 0 && (
              <table className={styles.levels}>
                <tbody>
                  <tr>
                    <th scope="row">In stock</th>
                    {marketPrice.atStock.map(({ stock }) => (
                      <th key={stock} scope="col">
                        {stock}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Price of one</th>
                    {marketPrice.atStock.map(({ stock, price }) => (
                      <td key={stock}>{priceInDust(price)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            )}
            <p className={styles.rule}>{marketPrice.rule}</p>
            {trading && <p className={styles.rule}>{trading}</p>}
          </>
        ) : (
          <p className="muted">Price not known</p>
        )}
      </InspectorSection>

      {usedBy.length > 0 && (
        <InspectorSection title="Pays for">
          <PaysFor {...{ resource, answer, buildings, player, onOpen }} />
        </InspectorSection>
      )}
      <Lore text={text} />
    </>
  );
}

/** Of the lines of a building those that name the resource. */
const linesAbout = ({ name }: Ref, lines: EffectLine[] = []) =>
  lines.filter(({ text }) => text.some((piece) => piece.text?.includes(name)));
