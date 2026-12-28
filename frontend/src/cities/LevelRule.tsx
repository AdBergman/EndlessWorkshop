import type { CitiesAnswer } from "@/game/cityTypes";
import type { Named } from "@/game/named";
import { eraOf, type Player } from "./cityList";
import { usualNeeds, weightsFor } from "./districtRules";
import { allOf, firstPriceInWords, needInWords, noneOf, ofFactions } from "./words";
import styles from "./LevelRule.module.css";

interface LevelRuleProps {
  answer: CitiesAnswer;
  player: Player;
  onOpen: (building: Named) => void;
}

/** What holds for every District and is said once: how it levels up, and what its price counts. */
export function LevelRule({ answer: { districts, levelWeights, notInPrices }, player, onOpen }: LevelRuleProps) {
  const { faction } = player;
  const [usual, ...others] = usualNeeds(districts, 2, faction);
  const [third] = usualNeeds(districts, 3, faction);
  const thirdOfOthers = third ? undefined : usualNeeds(districts, 3)[0];
  if (!usual) return null;

  const required = districts.find(({ building }) => building.ref.key === usual.of?.key)?.building;
  const era = required && eraOf(required, faction);
  const weighty = weightsFor(levelWeights, player);
  const weights = [...new Set(weighty.map((one) => one.weight))].map((weight) => {
    const names = weighty.filter((one) => one.weight === weight).map((one) => one.name);
    return `${allOf(names)} ${names.length === 1 ? "counts" : "count"} as ${weight}. `;
  });
  return (
    <p className={styles.rule}>
      <strong>
        Level 2 with{" "}
        {required ? <button onClick={() => onOpen(required.ref)}>{needInWords(usual)}</button> : needInWords(usual)} beside it
        {faction && third && `, level 3 with ${third.amount}`}.
      </strong>{" "}
      {required &&
        `${required.ref.name}: ${era ? `from Era ${era}` : "no fixed Era"}, ${required.costs.map(firstPriceInWords).join(" · ") || "no price"}. `}
      {!faction && others.map((need) => `With ${needInWords(need)} ${ofFactions(need.onlyFor)}. `)}
      {!faction && third && `Level 3 is ${ofFactions(third.onlyFor)} only, with ${third.amount}. `}
      {thirdOfOthers && `Level 3 is ${ofFactions(thirdOfOthers.onlyFor)} only. `}
      {weights}
      <span className={styles.prices}>
        Prices count the Districts of the same City, but {noneOf(notInPrices.map((one) => one.name))}.
      </span>
    </p>
  );
}
