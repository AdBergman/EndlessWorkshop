import { Fragment, type ReactNode } from "react";
import { isOfUseToo, neighboursOf, type Player } from "@/game/buildings/forPlayer";
import { FromNeighbour } from "@/game/buildings/FromNeighbour";
import { Gives } from "@/game/buildings/Gives";
import { oneOf, secondInWords } from "@/game/buildings/words";
import type { CitiesAnswer, District } from "@/game/cityTypes";
import { FactionDot } from "@/game/FactionDot";
import { whoHas } from "@/game/forWhom";
import { EffectLines, GameText } from "@/game/GameText";
import { nameOfYield } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { Lore } from "@/game/Lore";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { BuildingHeading } from "./BuildingHeading";
import { Change } from "./Change";
import { asDistrictEntry } from "./cityList";
import { builderOf, givesTo, hasUsualPlace, improvementsFor, levelsOf, levelsForOthers, perLevel } from "./districtRules";
import { DistrictPrice } from "./DistrictPrice";
import { LevelLine } from "./LevelLine";
import { LevelsForOthers } from "./LevelsForOthers";
import { WaysToUnlock } from "./WaysToUnlock";
import { eraInWords, fromLevelInWords } from "./words";
import styles from "./CityInspector.module.css";

interface DistrictInspectorProps {
  district: District;
  answer: CitiesAnswer;
  factions: MajorFaction[];
  player: Player;
  plan?: OpenPlan;
  /** Said when it is not in the table beside it. */
  outsideFilters: boolean;
  onOpen: (building: Named) => void;
}

export function DistrictInspector(props: DistrictInspectorProps) {
  const { district, answer, factions, player, plan, outsideFilters, onOpen } = props;
  const { building, adjacency, placement } = district;
  const { districts, improvements, notInPrices } = answer;
  const { faction } = player;
  const { ref, standsFor, lore } = building;
  const given = givesTo(district, districts, faction);
  const levelled = levelsForOthers(district, districts, faction);
  const helping = improvementsFor(district, improvements, player);
  const special = placement.filter((rule) => rule.byGame);
  const others = placement.filter((rule) => !rule.byGame);
  const versions = districts.filter((other) => other.building.standsFor?.key === ref.key);

  const link = (to: Named, words: ReactNode = to.name) => (
    <button className={styles.link} onClick={() => onOpen(to)}>
      {words}
    </button>
  );
  // Of a District that is not for the faction at all, the heading says so once.
  const noUse = isFor(building, faction) && ` · of no use to the ${faction?.name}`;

  return (
    <>
      <BuildingHeading entry={asDistrictEntry(district)} factions={factions} faction={faction}>
        {standsFor && <small>In place of {link(standsFor)}</small>}
        {versions.map(({ building: version }) => (
          <small key={version.ref.key}>
            {whoHas(version.onlyFor, factions)}: {link(version.ref)} in its place
          </small>
        ))}
        <DistrictPrice building={building} notInPrices={notInPrices} />
      </BuildingHeading>
      {outsideFilters && <small>Outside the current filters</small>}

      <InspectorSection title="Gives by itself">
        <ByItself district={district} player={player} />
      </InspectorSection>

      {adjacency.length > 0 && (
        <InspectorSection title="Gains from its neighbours">
          <InspectorList>
            {adjacency.map((line, index) => {
              const isUseful = isOfUseToo(line, player);
              const names = neighboursOf(building, line, player).map(({ name }) => name);
              return (
                <li key={index} className={isUseful ? undefined : "muted"}>
                  <FromNeighbour building={building} line={line} player={player} onOpen={onOpen} />
                  {!line.each && <span className="muted"> · {secondInWords(line, oneOf.format(names))}</span>}
                  {!isUseful && noUse}
                </li>
              );
            })}
          </InspectorList>
        </InspectorSection>
      )}

      {(given.length > 0 || levelled.length > 0) && (
        <InspectorSection title="Gives to its neighbours">
          <InspectorList>
            {given.map(({ to, line, fromLevel }, index) => {
              const canHave = isFor(to.building, faction);
              const isUseful = canHave && isOfUseToo(line, player);
              return (
                <li key={index} className={isUseful ? undefined : "muted"}>
                  {link(to.building.ref)}{" "}
                  <span className={isUseful && (line.amount ?? 0) < 0 ? styles.loss : undefined}>
                    <Change line={line} />
                  </span>
                  <span className="muted">
                    {" · "}
                    {line.each ? `each ${ref.name}` : secondInWords(line, ref.name)}
                    {fromLevelInWords(fromLevel)}
                  </span>
                  {canHave ? !isUseful && noUse : ` · not for the ${faction?.name}`}
                </li>
              );
            })}
          </InspectorList>
          <LevelsForOthers steps={levelled} />
        </InspectorSection>
      )}

      {helping.length > 0 && (
        <InspectorSection title="Improvements for it">
          <InspectorList>
            {helping.map(({ improvement, lines, era }) => (
              <li key={improvement.ref.key}>
                {link(improvement.ref)}{" "}
                {!faction && improvement.onlyFor.length === 1 && (
                  <FactionDot faction={improvement.onlyFor[0]} says={`Only ${improvement.onlyFor[0].name}`} />
                )}
                {lines.map(({ text }, index) => (
                  <Fragment key={index}>
                    {index > 0 && " · "}
                    <GameText text={text} />
                  </Fragment>
                ))}
                <span className="muted"> · {eraInWords(era)}</span>
              </li>
            ))}
          </InspectorList>
        </InspectorSection>
      )}

      {placement.length > 0 && (
        <InspectorSection title="Where it can stand">
          {special.map(({ text }, index) => (
            <p key={index} className={styles.place}>
              {text && <GameText text={text} />}
            </p>
          ))}
          {others.length > 0 && (
            <details className={styles.folded}>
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
        </InspectorSection>
      )}

      <WaysToUnlock building={building} faction={faction} plan={plan} builtBy={builderOf(district)} />
      <Lore text={lore} />
    </>
  );
}

/** What each level gives, worked out, and the other lines. */
function ByItself({ district, player }: { district: District; player: Player }) {
  const { building } = district;
  const levels = levelsOf(district, player.faction);
  // With one level its lines say all.
  const { amounts, others } = levels.length > 0 ? perLevel(building) : { amounts: [], others: building.effects };
  return (
    <>
      {amounts.length > 0 && (
        <table className={styles.levels}>
          <thead>
            <tr>
              <td />
              {[1, ...levels.map((level) => level.number)].map((number) => (
                <th key={number} scope="col">
                  Level {number}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {amounts.map(({ of, amount }) => (
              <tr key={of}>
                <th scope="row">{nameOfYield(of)}</th>
                {[1, ...levels.map((level) => level.number)].map((number) => (
                  <td key={number}>+{(amount * number).toLocaleString("en")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(others.length > 0 || amounts.length === 0) && (
        <Gives building={{ ...building, effects: others }} player={player} nothing="Nothing by itself" />
      )}
      {levels.map((level) => (
        <div key={level.number} className={styles.level}>
          <LevelLine level={level} building={building} faction={player.faction} />
          <EffectLines effects={level.adds} />
        </div>
      ))}
      {levels.length === 0 && <p className={styles.level}>Stays at level 1</p>}
    </>
  );
}
