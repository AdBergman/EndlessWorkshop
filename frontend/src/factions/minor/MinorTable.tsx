import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { FactionsAnswer, MinorFactionLine } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { GroupHeading } from "@/parts/GroupHeading";
import { Opened } from "../Buildings";
import tables from "../table.module.css";
import { AllEffects } from "../Traits";
import { eatsInWords, mealOf, usualOf } from "../words";
import { isAmong, neededFor } from "./words";
import styles from "./MinorTable.module.css";

interface MinorTableProps {
  answer: FactionsAnswer;
  found: MinorFactionLine[];
  /** The one of the reader. */
  faction?: { key: string };
}

/** What each minor faction gives, those that attack nobody first. */
export function MinorTable({ answer: { minor, tempers, major, sameForAll }, found, faction }: MinorTableProps) {
  const peoples = minor.flatMap(({ populations }) => populations);
  const meal = usualOf(peoples.map(mealOf));
  const first = usualOf(peoples.flatMap(({ collection }) => collection.slice(0, 1)).map((step) => neededFor(step, faction)));
  const me = major.find(({ ref }) => ref.key === faction?.key)?.ref;
  const isClosed = me && sameForAll.joining && !isAmong(sameForAll.joining.populationFor, me);
  const ofPeople = isClosed ? styles.closed : undefined;
  return (
    <table className={`${tables.table} ${styles.table}`} aria-label="Minor factions">
      <thead>
        <tr>
          <th scope="col">Minor faction</th>
          <th scope="col">As your Protectorate</th>
          <th scope="col">Each of its people</th>
          <th scope="col">With {first} in your empire</th>
          <th scope="col">Its units</th>
        </tr>
      </thead>
      {tempers.map(({ ref: { key, name }, says, attacksFirst }) => {
        const rows = found.filter(({ temper }) => temper.key === key);
        if (rows.length === 0) return null;
        return (
          <tbody key={key}>
            <tr className={styles.group}>
              <th scope="rowgroup" colSpan={5}>
                <GroupHeading
                  title={<span className={attacksFirst ? styles.hostile : undefined}>{name}</span>}
                  amount={rows.length}
                  note={<GameText text={says[0]} />}
                />
              </th>
            </tr>
            {rows.map(({ ref, alliance, populations, buildings, unitClasses }) => (
              <tr key={ref.key}>
                <th scope="row">
                  <strong>
                    <Link to={addressOf(ref) ?? ""}>{ref.name}</Link>
                  </strong>
                </th>
                <td data-label="Protectorate">
                  {alliance.map(({ effects }, index) => (
                    <EffectLines key={index} effects={effects} />
                  ))}
                </td>
                <td data-label="Each one" className={ofPeople}>
                  {populations.map((people) => (
                    <div key={people.ref.key}>
                      {people.effects.length > 0 ? <AllEffects effects={people.effects} /> : <NotKnown />}
                      {mealOf(people) !== meal && <p>{eatsInWords(people)}</p>}
                    </div>
                  ))}
                </td>
                <td data-label={`With ${first}`} className={ofPeople}>
                  {populations.map(({ ref, collection: [step] }) =>
                    step ? (
                      <div key={ref.key} className={styles.building}>
                        {neededFor(step, faction) !== first && `With ${neededFor(step, faction)}: `}
                        {step.opens.length > 0 && <Opened things={step.opens} buildings={buildings} others={major.length} />}
                        <AllEffects effects={step.effects} />
                      </div>
                    ) : null,
                  )}
                </td>
                <td data-label="Units">{unitClasses.map(({ name }) => name).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        );
      })}
    </table>
  );
}
