import type { MajorFactionAnswer, Population } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { NotKnown } from "@/game/NotKnown";
import { bonusesStay, eatsInWords, workInWords } from "@/game/populationWords";
import { numberInWords } from "@/game/words";
import { Rows } from "./Rows";
import { AllEffects } from "./Traits";
import rows from "./rows.module.css";
import styles from "./People.module.css";

/** The peoples that only this faction has: what each one brings, and what enough of them bring. */
export const People = ({ faction }: { faction: MajorFactionAnswer }) => (
  <>
    <p className={rows.lead}>
      The numbers count your whole empire. {bonusesStay} {workInWords(faction.populations)}
    </p>
    {faction.populations.map((people) => (
      <section key={people.ref.key} className={styles.people}>
        <h3>{people.ref.name}</h3>
        <OnePeople people={people} faction={faction} />
      </section>
    ))}
  </>
);

function OnePeople({ people, faction }: { people: Population; faction: MajorFactionAnswer }) {
  const { explainedBy, effects, collection, madeBy } = people;
  const explained = faction.traits.find(({ ref }) => ref.key === explainedBy?.key)?.text;
  return (
    <Rows
      rows={[
        {
          title: "Per Population",
          content: (
            <>
              <AllEffects effects={effects} />
              {effects.length === 0 && (explained ? <GameText text={explained} /> : <NotKnown />)}
              <p className="muted">{eatsInWords(people)}</p>
            </>
          ),
        },
        ...collection.map(({ at, opens, effects }) => ({
          title: `With ${numberInWords(at)}`,
          content: (
            <>
              {opens.length > 0 && (
                <p>
                  Unlocks <Names things={opens} />
                </p>
              )}
              <AllEffects effects={effects} />
            </>
          ),
        })),
        ...(madeBy.length > 0 ? [{ title: "Produced by", content: <Names things={madeBy} /> }] : []),
      ]}
    />
  );
}
