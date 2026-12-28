import type { MajorFactionAnswer, Population } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { allOf, numberInWords } from "@/game/words";
import { Opened } from "./Buildings";
import { Names } from "./Names";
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
  const work = [...new Set(populations.flatMap((people) => people.work))].map((name) => `“on\u00a0${name}”`);
  return (
    <>
      <p className={styles.lead}>
        The numbers count your whole empire. A bonus you have reached stays, even if you fall below the number later.
        {work.length > 0 && ` ${allOf(work)}: only while it works as one.`}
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
  const { explainedBy, eats, effects, collection, madeBy } = people;
  const explained = faction.traits.find(({ ref }) => ref.key === explainedBy?.key)?.text;
  return (
    <dl>
      <div>
        <dt>Each one</dt>
        <dd>
          <AllEffects effects={effects} />
          {effects.length === 0 && (explained ? <GameText text={explained} /> : <NotKnown />)}
          <p className="muted">{eats ? `Eats ${eats.amount} ${eats.of.name} each turn` : "What it eats is not known"}</p>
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
