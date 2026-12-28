import type { Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import type { CitiesAnswer, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { EffectLines } from "@/game/GameText";
import { Lore } from "@/game/Lore";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import { OpenedList, OpenedSection } from "@/parts/Opened";
import { PaysFor } from "./PaysFor";
import { boosterOf } from "./resourceList";
import { boosterInWords, priceInDust } from "./words";
import styles from "./CityDetails.module.css";

interface ResourceDetailsProps {
  resource: Resource;
  answer: CitiesAnswer;
  player: Player;
  /** How the price of the market becomes what a player pays and gets, unless it is said beside the inspector. */
  trading?: string;
  /** Said when it is not in the table beside it. */
  outsideFilters: boolean;
  onOpen: (thing: Named) => void;
}

export function ResourceDetails({ resource, answer, player, trading, outsideFilters, onOpen }: ResourceDetailsProps) {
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
        <OpenedSection title="As a Resource Booster">
          <Gives building={{ ...boosterOf(resource), onlyFor: [] }} player={player} />
          {boosterInWords(resourceRules) && <p className={styles.rule}>{boosterInWords(resourceRules)}</p>}
        </OpenedSection>
      )}

      <OpenedSection title="Who makes it">
        {extractor && (
          <>
            <p className={styles.line}>
              <strong>{extractor.ref.name}</strong> · <Costs costs={extractor.costs} />
            </p>
            <EffectLines effects={extractor.effects} />
          </>
        )}
        <OpenedList>
          {givenBy.map(({ ref: giver, faction, effects }) => (
            <li key={giver.key} className={player.faction && faction && faction.key !== player.faction.key ? "muted" : undefined}>
              {buildings.some((building) => building.ref.key === giver.key) ? (
                <button className={styles.link} onClick={() => onOpen(giver)}>
                  {giver.name}
                </button>
              ) : (
                <ThingLink thing={giver} />
              )}
              {faction && <span className="muted"> · {faction.name}</span>}
              <EffectLines effects={effects} />
            </li>
          ))}
        </OpenedList>
        {!extractor && givenBy.length === 0 && <p className="muted">Nothing by the game's data</p>}
      </OpenedSection>

      <OpenedSection title="Marketplace">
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
      </OpenedSection>

      {usedBy.length > 0 && (
        <OpenedSection title="Pays for">
          <PaysFor {...{ resource, answer, buildings, player, onOpen }} />
        </OpenedSection>
      )}
      <Lore text={text} />
    </>
  );
}
