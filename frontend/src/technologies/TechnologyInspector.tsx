import { FactionDot } from "@/game/FactionDot";
import { EffectLines, GameText } from "@/game/GameText";
import { HowToGetIt } from "@/game/HowToGetIt";
import { isFor } from "@/game/isFor";
import { Lore } from "@/game/Lore";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import { science } from "@/game/plan/words";
import type { Technology } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { GiftName, OpensAndGives } from "./OpensAndGives";
import { forWhom } from "./technologyList";
import { UnitGains } from "./UnitGains";
import { kindsOfUnlock, mostUnits, questInWords, specializing } from "./words";
import styles from "./TechnologyInspector.module.css";

interface TechnologyInspectorProps {
  technology: Technology;
  /** Of all factions. */
  technologies: Technology[];
  factions: Ref[];
  faction?: Ref;
  /** Undefined without a faction. */
  plan?: OpenPlan;
  /** Said when the technology is not in the table beside it. */
  outsideFilters: boolean;
  onOpen: (technology: Named) => void;
}

export function TechnologyInspector(props: TechnologyInspectorProps) {
  const { technology, technologies, factions, faction, plan, outsideFilters, onOpen } = props;
  const { ref, era, unlocks, requires, excludes, sources, lore } = technology;
  const neededBy = technologies.filter(
    (other) => isFor(other, faction) && other.requires.some((required) => required.key === ref.key),
  );
  const isLong = unlocks.length > mostUnits;
  const gives = <Gives technology={technology} />;
  const whereInPlan = (other: Ref) => {
    if (!plan) return undefined;
    if (plan.isStarting(other)) return "you start with it";
    const step = plan.stepOf(other);
    if (!step) return "not in your plan";
    return step.place ? `place ${step.place} in your plan` : "in your plan, but not counted";
  };
  const others = (title: string, some: Ref[], { inFull, saysWhere }: { inFull?: true; saysWhere?: true } = {}) =>
    some.length > 0 && (
      <InspectorSection title={title}>
        <InspectorList>
          {some.map((other) => (
            <OtherTechnology
              key={other.key}
              name={other}
              technology={technologies.find((one) => one.ref.key === other.key)}
              where={saysWhere && whereInPlan(other)}
              inFull={inFull}
              onOpen={onOpen}
            />
          ))}
        </InspectorList>
      </InspectorSection>
    );

  return (
    <>
      <Heading technology={technology} factions={factions} />
      {plan && isFor(technology, plan.faction) && <InPlan technology={ref} plan={plan} />}
      {outsideFilters && <small>Outside the current filters</small>}
      {others("Prerequisite", requires, { saysWhere: true })}
      {/* With all it opens and gives, so that both can be read here. */}
      {others("Exclusive with", excludes, { inFull: true })}
      {/* The sentence of the game says who the many are. */}
      {isLong && gives}
      {kindsOfUnlock.map(({ title, isOne }) => {
        const some = unlocks.filter(isOne);
        if (some.length === 0) return null;
        return (
          <InspectorSection key={title} title={title}>
            {title === specializing ? (
              <UnitGains units={some.flatMap((unlock) => unlock.thing ?? [])} />
            ) : (
              <InspectorList>
                {some.map(({ thing, name, text }, index) => (
                  <li key={index}>
                    {thing ? <ThingLink thing={thing} /> : <strong>{name}</strong>}
                    {text && (
                      <div>
                        <GameText text={text} />
                      </div>
                    )}
                  </li>
                ))}
              </InspectorList>
            )}
          </InspectorSection>
        );
      })}
      {!isLong && gives}
      <HowToGetIt title={era ? "Other ways to get it" : undefined} thing={{ sources }} />
      {others("Needed by", neededBy.map((other) => other.ref))}
      <Lore text={lore} />
    </>
  );
}

function Heading({ technology, factions }: { technology: Technology; factions: Ref[] }) {
  const { ref, onlyFor, era, field, lowestPrice } = technology;
  const facts = [onlyFor.length > 0 && forWhom(technology, factions), era && `Era ${era}`, field].filter(Boolean).join(" · ");
  return (
    <div className={styles.heading}>
      <h2>{ref.name}</h2>
      <small>
        {onlyFor.length === 1 ? (
          <>
            <FactionDot faction={onlyFor[0]} />
            Only {facts}
          </>
        ) : (
          facts
        )}
      </small>
      <p>
        {lowestPrice !== undefined ? (
          <>
            From <strong>{lowestPrice.toLocaleString("en")}</strong> Science, rises with each technology
          </>
        ) : (
          (questInWords(technology) ?? "Price not known")
        )}
      </p>
    </div>
  );
}

function InPlan({ technology, plan }: { technology: Ref; plan: OpenPlan }) {
  if (plan.isStarting(technology)) return <p className={styles.inPlan}>You start with it.</p>;
  const step = plan.stepOf(technology);
  return (
    <div className={styles.inPlan}>
      {step?.place && (
        <p>
          Place {step.place}: {step.price === undefined ? "price not known" : science(step.price)}
        </p>
      )}
      {step && !step.place && <p>In the plan, but not counted.</p>}
      <button onClick={() => (step ? plan.remove(technology) : plan.put(technology))}>
        {step ? "Remove from plan" : "+ Add to plan"}
      </button>
    </div>
  );
}

interface OtherTechnologyProps {
  name: Ref;
  /** Undefined when the game file names one that it does not have. */
  technology?: Technology;
  /** Its place in the plan, in words. */
  where?: string;
  inFull?: true;
  onOpen: (technology: Named) => void;
}

function OtherTechnology({ name, technology, where, inFull, onOpen }: OtherTechnologyProps) {
  return (
    <li>
      <button className={styles.name} onClick={() => onOpen(name)}>
        {name.name}
      </button>
      <span className="muted">{[technology?.era && `Era ${technology.era}`, where].filter(Boolean).map((words) => ` · ${words}`)}</span>
      {inFull && technology && (
        <div>
          <OpensAndGives technology={technology} />
        </div>
      )}
    </li>
  );
}

/** Its own lines, and what it hands over. */
function Gives({ technology: { effects, gives } }: { technology: Technology }) {
  if (effects.length + gives.length === 0) return null;
  return (
    <InspectorSection title="Gives">
      <EffectLines effects={effects} />
      {gives.map((gift, index) => (
        <div key={index} className={styles.gift}>
          <GiftName gift={gift} />
        </div>
      ))}
    </InspectorSection>
  );
}
