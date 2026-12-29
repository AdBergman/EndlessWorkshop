import { use } from "react";
import type { Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import type { CitiesAnswer, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { EffectLines, GameText } from "@/game/GameText";
import type { Named } from "@/game/named";
import { Facts, ForModders, NameAlone, OpenedList, OpenedSection, ValuesInFiles } from "@/game/Opened";
import { ThingLink } from "@/game/ThingLink";
import { RowSays, StandsAlone } from "@/parts/standsAlone";
import { iconOfResource } from "./look";
import { PaysFor } from "./PaysFor";
import { boosterOf } from "./resourceList";
import { boosterInWords, marketInWords, priceInDust, tradingInWords } from "./words";
import styles from "./details.module.css";

interface ResourceDetailsProps {
  resource: Resource;
  answer: CitiesAnswer;
  player: Player;
  outsideFilters: boolean;
  onOpen: (thing: Named) => void;
}

/** What a resource is, under its row: its sources, its use and its price. */
export function ResourceDetails({ resource, answer, player, outsideFilters, onOpen }: ResourceDetailsProps) {
  const { ref, group, text, marketPrice, booster, extractor, givenBy, usedBy } = resource;
  const { improvements, districts, resourceRules } = answer;
  const isAlone = use(StandsAlone);
  const rowSays = use(RowSays);
  const buildings = [...improvements, ...districts.map(({ building }) => building)];
  return (
    <>
      <NameAlone name={ref.name} icon={iconOfResource(resource)} isOutside={outsideFilters} />
      <div>
        <div className={styles.sections}>
          {booster.length > 0 && (
            <OpenedSection title="Resource Booster">
              {isAlone && <Gives building={{ ...boosterOf(resource), onlyFor: [] }} player={player} />}
              {boosterInWords(resourceRules) && <p>{boosterInWords(resourceRules)}</p>}
            </OpenedSection>
          )}
          <OpenedSection title="Source">
            {extractor && (
              <>
                <p>
                  {extractor.ref.name}
                  {!rowSays.has("extractor") && (
                    <>
                      , <Costs costs={extractor.costs} />
                    </>
                  )}
                </p>
                <EffectLines effects={extractor.effects} />
              </>
            )}
            <OpenedList>
              {givenBy.map(({ ref: giver, faction, effects }) => (
                <li key={giver.key} className={player.faction && faction && faction.key !== player.faction.key ? "muted" : undefined}>
                  {buildings.some((building) => building.ref.key === giver.key) ? (
                    <button className="link" onClick={() => onOpen(giver)}>
                      {giver.name}
                    </button>
                  ) : (
                    <ThingLink thing={giver} />
                  )}
                  {faction && <span className="muted">, {faction.name}</span>}
                  <EffectLines effects={effects} />
                </li>
              ))}
            </OpenedList>
            {!extractor && givenBy.length === 0 && <p className="muted">None in the game's data</p>}
          </OpenedSection>
          {usedBy.length > 0 && (
            <OpenedSection title="Use">
              <PaysFor {...{ resource, answer, buildings, player, onOpen }} />
            </OpenedSection>
          )}
          {text && (
            <p className={styles.lore}>
              <GameText text={text} />
            </p>
          )}
        </div>
        <ValuesInFiles thing={resource} />
      </div>
      <div>
        <Facts
          facts={[
            // Else the heading over the rows says it.
            ["Type", isAlone && (group === "strategic" ? "Strategic resource" : "Luxury resource")],
            [
              "Price",
              marketPrice
                ? marketPrice.atStock.map(({ stock, price }) => (
                    <div key={stock}>
                      {priceInDust(price)} at {stock} in stock
                    </div>
                  ))
                : "Not known",
            ],
            ["Marketplace", marketPrice && marketInWords(marketPrice)],
            ["Trading", marketPrice && tradingInWords(resourceRules)],
          ]}
        />
        <ForModders thing={resource} valuesAreApart />
      </div>
    </>
  );
}
