import { Link } from "react-router-dom";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { FactionDot } from "@/game/FactionDot";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { AllEffects, WhatItDoes } from "../Traits";
import { isAmong } from "../words";
import { broughtBy, pointsInWords, traitsOf, withTheFactions } from "./words";
import styles from "./OtherChoices.module.css";

/** What a faction is put together from beside its traits. */
export function OtherChoices({ answer }: { answer: CustomFactionAnswer }) {
  const { affinities, rosters, battleAffinities, populations, noQuests, forTheComputer } = answer;
  const fromQuests = battleAffinities.filter(({ faction }) => !faction);
  return (
    <HowItWorks title="Affinity, Units and what else you choose">
      <div className={styles.choices}>
        <h2 className="kicker">One affinity, the Units of one faction, one Battle Affinity</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Faction</th>
              <th scope="col">Affinity</th>
              <th scope="col">Units</th>
              <th scope="col">Battle Affinity</th>
            </tr>
          </thead>
          <tbody>
            {affinities.map((affinity) => {
              const { faction, points, text, effects, brings } = affinity;
              const units = rosters.find((roster) => roster.faction.key === faction.key);
              const battle = battleAffinities.find((one) => one.faction?.key === faction.key);
              const allowed = rosters.filter(({ onlyFor, notFor }) => isAmong(onlyFor, faction) || (onlyFor.length === 0 && !isAmong(notFor, faction)));
              const notForSale = broughtBy(faction, traitsOf(answer));
              return (
                <tr key={faction.key}>
                  <th scope="row">
                    <FactionDot faction={faction} /> <ThingLink thing={faction} />
                  </th>
                  <td data-label="Affinity">
                    <strong>{pointsInWords(points)} points.</strong> {text && <GameText text={text} />}
                    <AllEffects effects={effects} />
                    {brings.length > 0 && (
                      <small>
                        Brings <Names things={brings} />
                        {notForSale.length > 0 && (
                          <>
                            , so you cannot buy <Names things={notForSale} />
                          </>
                        )}
                        .
                      </small>
                    )}
                    {allowed.length === 1 && <small>Its only Units: {allowed[0].ref.name}</small>}
                  </td>
                  <td data-label="Units">
                    {units && (
                      <>
                        <Link to={`/units?faction=${encodeURIComponent(faction.key)}`}>{units.ref.name}</Link>, {pointsInWords(units.points)} points
                        {units.onlyFor.length > 0 && <small>Only with the affinity of {withTheFactions(units.onlyFor)}</small>}
                      </>
                    )}
                  </td>
                  <td data-label="Battle Affinity">
                    {battle && <BattleAffinity {...battle} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Part title="What an affinity does not bring">
        <p>The traits of its faction. You buy them one by one, in the table below.</p>
        <p className="muted">An affinity also opens and closes technologies and Districts. They are not listed here yet.</p>
      </Part>
      <Part title="Population and Leader">
        <p>
          You choose one of {populations.count} <Link to="/codex?view=contents&kind=population">Populations</Link>
          {populations.points === 0 ? ", and none costs a point." : `, for up to ${populations.points} points.`} You also choose a Leader.
        </p>
      </Part>
      {noQuests && (
        <Part title="Quests">
          <p>
            <GameText text={noQuests} />
          </p>
        </Part>
      )}
      {fromQuests.length > 0 && (
        <Part title="Battle Affinities from quests">
          {fromQuests.map((one) => (
            <div key={one.trait.ref.key}>
              <BattleAffinity {...one} />
            </div>
          ))}
          <p className="muted">Whether you can choose {fromQuests.length === 1 ? "it" : "them"} is Not known.</p>
        </Part>
      )}
      <Part title="For the computer">
        <p>
          {forTheComputer.length} more traits say how the computer plays a faction: <Names things={forTheComputer} />.
        </p>
      </Part>
    </HowItWorks>
  );
}

const BattleAffinity = ({ trait, points }: CustomFactionAnswer["battleAffinities"][number]) => (
  <>
    <ThingLink thing={trait.ref} />, {pointsInWords(points)} points
    <WhatItDoes trait={trait} />
  </>
);
