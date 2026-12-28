import type { Player } from "@/game/buildings/forPlayer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { forWhom, theFactions, useFactions } from "@/game/forWhom";
import type { Named } from "@/game/named";
import { firstPriceInWords } from "@/game/price";
import { Explained, FirstSentence, Part } from "@/parts/HowItWorks";
import { asDistrictEntry, eraOf } from "./cityList";
import { usualNeeds, weightsFor } from "./districtRules";
import { allOf, needInWords, noneOf } from "./words";

interface HowDistrictsWorkProps {
  answer: CitiesAnswer;
  player: Player;
  onOpen: (building: Named) => void;
}

/** What holds for every District and is said once: how it levels up, and what its price counts. */
export function HowDistrictsWork({ answer: { districts, levelWeights, notForLevels, notInPrices }, player, onOpen }: HowDistrictsWorkProps) {
  const { faction } = player;
  const [usual, ...others] = usualNeeds(districts, 2, faction);
  const [third] = usualNeeds(districts, 3, faction);
  const thirdOfOthers = third ? undefined : usualNeeds(districts, 3)[0];
  const factions = useFactions([third, thirdOfOthers].filter((need) => need !== undefined));
  if (!usual) return null;

  const requiredDistrict = districts.find(({ building }) => building.ref.key === usual.of?.key);
  const required = requiredDistrict?.building;
  const era = requiredDistrict && eraOf(asDistrictEntry(requiredDistrict), faction);
  const weighty = weightsFor(levelWeights, player);
  const weights = [...new Set(weighty.map((one) => one.weight))].map((weight) => {
    const names = weighty.filter((one) => one.weight === weight).map((one) => one.name);
    return `${allOf(names)} ${names.length === 1 ? "counts" : "count"} as ${weight}.`;
  });
  const isAnyDistrict = [usual, ...others].some((need) => !need.of);
  const without = isAnyDistrict ? notForLevels.filter(player.canHave).map((one) => one.name) : [];
  const more = [
    required &&
      `${required.ref.name}: ${era ? `from Era ${era}` : "no fixed Era"}, ${allOf(required.costs.map(firstPriceInWords)) || "no price"}.`,
    ...(faction ? [] : others.map((need) => `Level 2 with ${needInWords(need)} for ${theFactions(need.onlyFor)}.`)),
    !faction && third && `Level 3 with ${[third.amount, forWhom(third.onlyFor, factions)].filter(Boolean).join(", ")}.`,
    thirdOfOthers && `Level 3 is ${forWhom(thirdOfOthers.onlyFor, factions)}.`,
    ...weights,
    without.length > 0 && `${allOf(without)} ${without.length === 1 ? "does" : "do"} not count.`,
  ].filter((words) => words !== undefined && words !== false);
  return (
    <Explained id="districts" title="How Districts work">
      <FirstSentence>
        Level 2 with{" "}
        {required ? (
          <button className="link" onClick={() => onOpen(required.ref)}>
            {needInWords(usual)}
          </button>
        ) : (
          needInWords(usual)
        )}{" "}
        beside it{faction && third && `, level 3 with ${third.amount}`}.
      </FirstSentence>
      <Part title="Levels">
        {more.map((words) => (
          <p key={words}>{words}</p>
        ))}
      </Part>
      <Part title="Prices">
        <p>Prices count the Districts of the same City, but {noneOf(notInPrices.map((one) => one.name))}.</p>
      </Part>
    </Explained>
  );
}
