import type { MajorFactionAnswer, Population } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { NotKnown } from "@/game/NotKnown";
import { bonusesStay, eatsInWords, workInWords } from "@/game/populationWords";
import { numberInWords } from "@/game/words";
import { Opened } from "./Buildings";
import part from "./Part.module.css";
import { AllEffects } from "./Traits";
import styles from "./People.module.css";

interface PeopleProps {
  faction: MajorFactionAnswer;
  /** How many other factions there are. */
  others: number;
}

/** The peoples that only this faction has: what each one brings, and what enough of them bring. */
export function People({ faction, others }: PeopleProps) {
  const { populations } = faction;
  return (
    <>
      <p className={part.lead}>
        The numbers count your whole empire. {bonusesStay} {workInWords(populations)}
      </p>
      <div className={styles.peoples}>
        {populations.map((people) => (
          <section key={people.ref.key}>
            <h3>{people.ref.name}</h3>
            <OnePeople people={people} faction={faction} others={others} />
          </section>
        ))}
      </div>
    </>
  );
}

function OnePeople({ people, faction, others }: PeopleProps & { people: Population }) {
  const { explainedBy, effects, collection, madeBy } = people;
  const explained = faction.traits.find(({ ref }) => ref.key === explainedBy?.key)?.text;
  return (
    <dl>
      <div>
        <dt>Each one</dt>
        <dd>
          <AllEffects effects={effects} />
          {effects.length === 0 && (explained ? <GameText text={explained} /> : <NotKnown />)}
          <p className="muted">{eatsInWords(people)}</p>
        </dd>
      </div>
      {collection.map(({ number, at, opens, effects }) => (
        <div key={number}>
          <dt>
            With <strong>{numberInWords(at)}</strong>
          </dt>
          <dd>
            {opens.length > 0 && <Opened things={opens} buildings={[...faction.buildings, ...faction.sharedBuildings]} others={others} isSentence />}
            <AllEffects effects={effects} />
          </dd>
        </div>
      ))}
      {madeBy.length > 0 && (
        <div>
          <dt>Made by</dt>
          <dd>
            <Names things={madeBy} />
          </dd>
        </div>
      )}
    </dl>
  );
}
