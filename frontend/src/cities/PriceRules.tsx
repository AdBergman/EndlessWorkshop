import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { firstPrice } from "@/game/price";
import type { Cost } from "@/game/types";
import { firstPrices } from "./districtRules";
import { noneOf } from "./words";

/** The word for a District of any kind among the parts of a price. */
const anyDistrict = "District";

interface PriceRulesProps {
  building: Building;
  notInPrices: CitiesAnswer["notInPrices"];
}

/** Every price with what makes it grow, and the first three worked out. */
export function PriceRules({ building, notInPrices }: PriceRulesProps) {
  const { costs } = building;
  if (costs.length === 0) return "None";
  return costs.map((cost) => (
    <div key={cost.currency.key}>
      <PriceParts cost={cost} building={building} />
      {cost.rule && (
        <details>
          <summary>The whole rule</summary>
          <p>{cost.rule}</p>
          {cost.grows?.by.some((part) => part.per === anyDistrict) && (
            <p>Counted are the Districts of the same City, but {noneOf(notInPrices.map((one) => one.name))}.</p>
          )}
        </details>
      )}
    </div>
  ));
}

function PriceParts({ cost, building }: { cost: Cost; building: Building }) {
  const { grows, currency } = cost;
  const { price, from } = firstPrice(cost);
  if (price === undefined) return `${currency.name}, by a rule`;
  const by = grows?.by ?? [];
  const prices = firstPrices(cost, building);
  const other = by.length > 1 ? by.find((part) => part.per === anyDistrict) : undefined;
  return (
    <>
      <div>
        {from}
        {price.toLocaleString("en")} {currency.name}
      </div>
      {by.map((part) => (
        <div key={part.per}>
          +{part.amount} for each {part.per} in the City
        </div>
      ))}
      {prices && (
        <div>
          The first three: {prices.map((each) => each.toLocaleString("en")).join(", ")}
          {other && `, and ${other.amount} more for each other District`}
        </div>
      )}
    </>
  );
}
