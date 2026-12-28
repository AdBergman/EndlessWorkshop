import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { firstPrice } from "@/game/price";
import type { Cost } from "@/game/types";
import { firstPrices } from "./districtRules";
import { noneOf } from "./words";
import styles from "./CityInspector.module.css";

/** The word for a District of any kind among the parts of a price. */
const anyDistrict = "District";

interface DistrictPriceProps {
  building: Building;
  notInPrices: CitiesAnswer["notInPrices"];
}

/** Every price with what makes it grow, and the first three worked out. */
export function DistrictPrice({ building, notInPrices }: DistrictPriceProps) {
  const { costs } = building;
  if (costs.length === 0) return <p>No price</p>;
  return costs.map((cost) => (
    <div key={cost.currency.key} className={styles.price}>
      <PriceParts cost={cost} building={building} />
      {cost.rule && (
        <details className={styles.folded}>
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
  if (price === undefined) return <p>{currency.name}, by a rule</p>;
  const by = grows?.by ?? [];
  const prices = firstPrices(cost, building);
  const other = by.length > 1 ? by.find((part) => part.per === anyDistrict) : undefined;
  return (
    <>
      <p>
        {from}
        <strong>{price.toLocaleString("en")}</strong> {currency.name}
      </p>
      {by.map((part) => (
        <p key={part.per}>
          +{part.amount} for each {part.per} in the City
        </p>
      ))}
      {prices && (
        <p className="muted">
          {prices.map((each, index) => `${["1st", "2nd", "3rd"][index]} ${each.toLocaleString("en")}`).join(" · ")}
          {other && `, and ${other.amount} more for each other District`}
        </p>
      )}
    </>
  );
}
