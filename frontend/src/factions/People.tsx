import { PlaceLink } from "@/app/PlaceLink";
import type { MajorFactionAnswer, Population } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import { allOf, numberInWords } from "@/game/words";
import { Opened } from "./Buildings";
import { AllEffects } from "./Traits";
import { workInWords } from "./words";
import styles from "./People.module.css";

/** The peoples that only this faction has: what each one brings, and what enough of them bring. */
export function People({ faction }: { faction: MajorFactionAnswer }) {
  const { populations } = faction;
  const work = workInWords(populations.flatMap(({ effects }) => effects));
  return (
    <>
      <p className={styles.lead}>
        The numbers count your whole empire. A bonus you have reached stays, even if you fall below the number later.
        {work.length > 0 && ` ${allOf(work.map((words) => `“${words}”`))}: only while it works as one.`}
      </p>
      <div className={styles.peoples}>
        {populations.map((people) => (
          <section key={people.ref.key}>
            <h3>{people.ref.name}</h3>
            <OnePeople people={people} faction={faction} />
          </section>
        ))}
      </div>
    </>
  );
}

function OnePeople({ people, faction }: { people: Population; faction: MajorFactionAnswer }) {
  const { explainedBy, eats, effects, collection, madeBy } = people;
  const { traits, actions } = faction;
  const explained = traits.find(({ ref }) => ref.key === explainedBy?.key)?.text;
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
            {opens.length > 0 && <Opened things={opens} buildings={[...faction.buildings, ...faction.sharedBuildings]} isSentence />}
            <AllEffects effects={effects} />
          </dd>
        </div>
      ))}
      {madeBy.length > 0 && (
        <div>
          <dt>Made by</dt>
          <dd>
            {madeBy.map((thing, index) => (
              <span key={thing.key}>
                {index > 0 && ", "}
                {actions.some(({ ref }) => ref.key === thing.key) ? <PlaceLink id="actions">{thing.name}</PlaceLink> : <ThingLink thing={thing} />}
              </span>
            ))}
          </dd>
        </div>
      )}
    </dl>
  );
}
