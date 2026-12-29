import { use, type ReactNode } from "react";
import { isOfUseToo, neighboursOf, type Player } from "@/game/buildings/forPlayer";
import { FromNeighbour } from "@/game/buildings/FromNeighbour";
import { Gives } from "@/game/buildings/Gives";
import { oneOf, secondInWords } from "@/game/buildings/words";
import type { CitiesAnswer, District } from "@/game/cityTypes";
import { Emblem } from "@/game/Emblem";
import { whoHas } from "@/game/forWhom";
import { EffectLines, GameText } from "@/game/GameText";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction, YieldKind } from "@/game/types";
import { Drawing, Facts, ForModders, NameAlone, OpenedList, OpenedSection } from "@/parts/Opened";
import { RowSays, StandsAlone } from "@/parts/standsAlone";
import { eraFactOf, forWhomOf, isOnlyForInRow, limitOf, needsOf } from "./buildingFacts";
import { Change } from "./Change";
import { asDistrictEntry } from "./cityList";
import { builderOf, givesTo, hasPriceRules, hasUsualPlace, improvementsFor, levelsForOthers } from "./districtRules";
import { Levels } from "./Levels";
import { LevelsForOthers } from "./LevelsForOthers";
import { iconOf } from "./look";
import { PriceRules } from "./PriceRules";
import { eraInWords, fromLevelInWords } from "./words";
import { WithTraits } from "./WithTraits";
import styles from "./details.module.css";

interface DistrictDetailsProps {
  district: District;
  answer: CitiesAnswer;
  factions: MajorFaction[];
  player: Player;
  helps?: YieldKind;
  plan?: OpenPlan;
  outsideFilters: boolean;
  onOpen: (building: Named) => void;
}

/** What a District is, under its row: how it looks, what it does with what stands beside it, and the facts. */
export function DistrictDetails(props: DistrictDetailsProps) {
  const { district, answer, factions, player, helps, plan, outsideFilters, onOpen } = props;
  const { building, adjacency } = district;
  const { districts, improvements, notInPrices } = answer;
  const { faction } = player;
  const { ref, standsFor, lore } = building;
  const given = givesTo(district, districts, faction);
  const levelled = levelsForOthers(district, districts, faction);
  const helping = improvementsFor(district, improvements, player);
  const isAlone = use(StandsAlone);
  const rowSays = use(RowSays);
  const isPriceInRow = rowSays.has("price");
  const versions = districts.filter((other) => other.building.standsFor?.key === ref.key);
  // The row says what is of use, but only a hint in it says how "beside a" counts.
  const gains = adjacency.map((line) => ({ line, isUseful: isOfUseToo(line, player) })).filter(({ isUseful }) => isAlone || !isUseful);
  const counted = isAlone ? [] : adjacency.filter((line) => line.of && line.amount !== undefined && !line.each && isOfUseToo(line, player));
  const seconds = [counted.filter(({ amount = 0 }) => amount > 0), counted.filter(({ amount = 0 }) => amount < 0)]
    .filter((lines) => lines.length > 0)
    .map((lines) => secondInWords(lines[0], oneOf.format(new Set(lines.flatMap((line) => neighboursOf(building, line, player).map(({ name }) => name))))));

  const link = (to: Named, words: ReactNode = to.name) => (
    <button key={to.key} className="link" onClick={() => onOpen(to)}>
      {words}
    </button>
  );
  // Of a District that is not for the faction at all, the row says so once.
  const noUse = isFor(building, faction) && `, of no use to the ${faction?.name}`;

  return (
    <>
      <NameAlone name={ref.name} isOutside={outsideFilters} />
      <Drawing {...iconOf(building, helps)} />
      <div className={styles.sections}>
        {isAlone && (
          <OpenedSection title="Gives by itself">
            <Gives building={building} player={player} nothing="Nothing by itself" />
          </OpenedSection>
        )}
        <WithTraits district={district} faction={faction} />
        <OpenedSection title="Levels">
          <Levels district={district} faction={faction} />
        </OpenedSection>

        {(gains.length > 0 || seconds.length > 0) && (
          <OpenedSection title="Gains from its neighbours">
            <OpenedList>
              {seconds.map((words) => (
                <li key={words}>{words}</li>
              ))}
              {gains.map(({ line, isUseful }, index) => (
                <li key={index} className={isUseful ? undefined : "muted"}>
                  <FromNeighbour building={building} line={line} player={player} onOpen={onOpen} />{" "}
                  <small>
                    {line.each ? "Each one counts" : secondInWords(line, "one")}
                    {!isUseful && noUse}
                  </small>
                </li>
              ))}
            </OpenedList>
          </OpenedSection>
        )}

        {(given.length > 0 || levelled.length > 0) && (
          <OpenedSection title="Gives to its neighbours">
            <OpenedList>
              {given.map(({ to, line, fromLevel }, index) => {
                const canHave = isFor(to.building, faction);
                const isUseful = canHave && isOfUseToo(line, player);
                return (
                  <li key={index} className={isUseful ? undefined : "muted"}>
                    {link(to.building.ref)} <Change line={line} />{" "}
                    <small>
                      {line.each ? "Each one counts" : secondInWords(line, "one")}
                      {fromLevelInWords(fromLevel)}
                      {canHave ? !isUseful && noUse : `, not for the ${faction?.name}`}
                    </small>
                  </li>
                );
              })}
            </OpenedList>
            <LevelsForOthers steps={levelled} />
          </OpenedSection>
        )}

        {helping.length > 0 && (
          <OpenedSection title="Improvements for it">
            <OpenedList>
              {helping.map(({ improvement, lines, era }) => (
                <li key={improvement.ref.key}>
                  {link(improvement.ref)}{" "}
                  {!faction && improvement.onlyFor.length === 1 && (
                    <>
                      <Emblem faction={improvement.onlyFor[0]} says={`Only ${improvement.onlyFor[0].name}`} />{" "}
                    </>
                  )}
                  <span className="muted">{eraInWords(era)}</span>
                  <EffectLines effects={lines} />
                </li>
              ))}
            </OpenedList>
          </OpenedSection>
        )}
        {lore && (
          <p className={styles.lore}>
            <GameText text={lore} />
          </p>
        )}
      </div>
      <div>
        <Facts
          facts={[
            ["Price", (!isPriceInRow || hasPriceRules(building)) && <PriceRules building={building} notInPrices={notInPrices} isInRow={isPriceInRow} />],
            needsOf({ building, faction, plan, builtBy: builderOf(district) }),
            ...(isAlone ? [eraFactOf(asDistrictEntry(district), faction)] : []),
            ...(isOnlyForInRow(building, rowSays) ? [] : [forWhomOf(building, factions)]),
            // It stands under the name.
            ...(rowSays.has("name") ? [] : [limitOf(building)]),
            ["In place of", standsFor && link(standsFor)],
            [
              "Another for",
              versions.length > 0 &&
                versions.map(({ building: version }) => (
                  <div key={version.ref.key}>
                    {whoHas(version.onlyFor, factions)}: {link(version.ref)}
                  </div>
                )),
            ],
            [
              "Its place",
              district.placement.some(({ byGame }) => !byGame || !rowSays.has("name")) && (
                <Place district={district} districts={districts} isInRow={rowSays.has("name")} />
              ),
            ],
          ]}
        />
        <ForModders thing={{ ref, ...district }} />
      </div>
    </>
  );
}

interface PlaceProps {
  district: District;
  districts: District[];
  /** The rules that the game has words for stand under the name. */
  isInRow: boolean;
}

/** Where it can stand. The rules that the game has words for come first; most of the others are the same for every District. */
function Place({ district, districts, isInRow }: PlaceProps) {
  const special = district.placement.filter((rule) => rule.byGame);
  const others = district.placement.filter((rule) => !rule.byGame);
  return (
    <>
      {!isInRow && special.map(({ text }, index) => <div key={index}>{text && <GameText text={text} />}</div>)}
      {others.length > 0 && (
        <details>
          <summary>
            {special.length > 0 ? `${others.length} more ${others.length === 1 ? "rule" : "rules"}` : `All ${others.length} rules`}
            {hasUsualPlace(district, districts) && ", the same as for most Districts"}
          </summary>
          <ul>
            {others.map(({ text }, index) => (
              <li key={index}>{text ? <GameText text={text} /> : "One more rule, the game's data has no words for it"}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
