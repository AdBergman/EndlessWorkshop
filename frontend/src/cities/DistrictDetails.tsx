import { use, type ReactNode } from "react";
import { isOfUseToo, neighboursOf, type Player } from "@/game/buildings/forPlayer";
import { FromNeighbour } from "@/game/buildings/FromNeighbour";
import { Gives } from "@/game/buildings/Gives";
import { onlyFirstInWords } from "@/game/buildings/words";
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
import { allOf, eraInWords, fromLevelInWords } from "./words";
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
  // The row says what is of use, but only a hint in it says how "Beside a" counts.
  const gains = adjacency.map((line) => ({ line, isUseful: isOfUseToo(line, player) })).filter(({ isUseful }) => isAlone || !isUseful);
  const once = isAlone ? [] : adjacency.filter((line) => line.of && line.amount !== undefined && !line.each && isOfUseToo(line, player));
  const namesOnce = [...new Set(once.flatMap((line) => neighboursOf(building, line, player).map(({ name }) => name)))];

  const link = (to: Named, words: ReactNode = to.name) => (
    <button key={to.key} className="link" onClick={() => onOpen(to)}>
      {words}
    </button>
  );
  // Of a District that is not for the faction at all, the row says so once.
  const noUse = isFor(building, faction) && `of no use to the ${faction?.name}`;

  return (
    <>
      <NameAlone name={ref.name} isOutside={outsideFilters} />
      <Drawing {...iconOf(building, helps)} />
      <div className={styles.sections}>
        {isAlone && (
          <OpenedSection title="Base yield">
            <Gives building={building} player={player} nothing="–" />
          </OpenedSection>
        )}
        <WithTraits district={district} faction={faction} />
        <OpenedSection title="Levels">
          <Levels district={district} faction={faction} />
        </OpenedSection>

        {(gains.length > 0 || namesOnce.length > 0) && (
          <OpenedSection title="Adjacency">
            {namesOnce.length > 0 && (
              <p>{namesOnce.length === 1 ? onlyFirstInWords(namesOnce[0]) : `Only the first of each counts: ${allOf(namesOnce)}`}</p>
            )}
            <OpenedList>
              {gains.map(({ line, isUseful }, index) => (
                <li key={index} className={isUseful ? undefined : "muted"}>
                  <FromNeighbour building={building} line={line} player={player} onOpen={onOpen} />{" "}
                  <small>{[!line.each && onlyFirstInWords(), !isUseful && noUse].filter(Boolean).join(", ")}</small>
                </li>
              ))}
            </OpenedList>
          </OpenedSection>
        )}

        {(given.length > 0 || levelled.length > 0) && (
          <OpenedSection title="Effect on neighbors">
            {[true, false].map((each) => {
              const some = given.filter(({ line }) => line.each === each);
              return (
                some.length > 0 && (
                  <div key={`${each}`} className={styles.kind}>
                    <h4>{each ? "Each one counts" : onlyFirstInWords()}</h4>
                    <OpenedList>
                      {some.map(({ to, line, fromLevel }, index) => {
                        const canHave = isFor(to.building, faction);
                        const isUseful = canHave && isOfUseToo(line, player);
                        const but = canHave ? !isUseful && noUse : `not for the ${faction?.name}`;
                        return (
                          <li key={index} className={isUseful ? undefined : "muted"}>
                            {link(to.building.ref)} <Change line={line} />
                            {fromLevelInWords(fromLevel)}
                            {but && <small>, {but}</small>}
                          </li>
                        );
                      })}
                    </OpenedList>
                  </div>
                )
              );
            })}
            <LevelsForOthers steps={levelled} />
          </OpenedSection>
        )}

        {helping.length > 0 && (
          <OpenedSection title="Improvements">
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
            // Only here: the row has no room for whole sentences.
            ["Placement", district.placement.length > 0 && <Place district={district} districts={districts} />],
            ...(isAlone ? [eraFactOf(asDistrictEntry(district), faction)] : []),
            ...(isOnlyForInRow(building, rowSays) ? [] : [forWhomOf(building, factions)]),
            // It stands under the name.
            ...(rowSays.has("name") ? [] : [limitOf(building)]),
            ["In place of", standsFor && link(standsFor)],
            [
              "Other versions",
              versions.length > 0 &&
                versions.map(({ building: version }) => (
                  <div key={version.ref.key}>
                    {whoHas(version.onlyFor, factions)}: {link(version.ref)}
                  </div>
                )),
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
}

/** Where it can stand. The rules that the game has words for come first; most of the others are the same for every District. */
function Place({ district, districts }: PlaceProps) {
  const special = district.placement.filter((rule) => rule.byGame);
  const others = district.placement.filter((rule) => !rule.byGame);
  return (
    <>
      {special.map(({ text }, index) => <div key={index}>{text && <GameText text={text} />}</div>)}
      {others.length > 0 && (
        <details>
          <summary>
            {special.length > 0 ? `${others.length} more ${others.length === 1 ? "rule" : "rules"}` : `All ${others.length} rules`}
            {hasUsualPlace(district, districts) && ", the same as for most Districts"}
          </summary>
          <ul>
            {others.map(({ text }, index) => (
              <li key={index}>{text ? <GameText text={text} /> : "1 rule that the game's data does not describe"}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
