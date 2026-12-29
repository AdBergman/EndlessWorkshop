import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { isOfUse, playerOf, type Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import type { CitiesAnswer } from "@/game/cityTypes";
import { whoHas } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { yieldsIn } from "@/game/helpsWith";
import { FirstWays } from "@/game/HowToGetIt";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { NotKnown } from "@/game/NotKnown";
import { whereInPlan } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import { science } from "@/game/plan/words";
import type { Technology, Unlock } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, Ref } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Icon } from "@/parts/Icon";
import { Drawing, Facts, ForModders } from "@/parts/Opened";
import { RowSays } from "@/parts/standsAlone";
import { OpenedBuilding } from "./OpenedBuilding";
import { OwnLines } from "./OwnLines";
import styles from "./TechnologyDetails.module.css";
import { UnitGains } from "./UnitGains";
import { unlockIcon } from "./unlockIcon";
import { Unlocks } from "./Unlocks";
import { inPageOrder, isEvolution, questOf } from "./words";

export interface TechnologyDetailsProps {
  technology: Technology;
  /** Of all factions. */
  technologies: Technology[];
  /** Undefined while they are on the way, and when they could not be loaded. */
  cities?: CitiesAnswer;
  /** For the picture of a unit. */
  units?: UnitsAnswer;
  factions: Ref[];
  faction?: MajorFaction;
  /** The reader's own for the faction. */
  plan?: OpenPlan;
  /** What the row above it has said already. Undefined: there is no such row. */
  said?: "name" | "everything";
  /** Why there is none. */
  note?: string;
  /** Where the page explains the prices. */
  explained?: string;
  onOpen: (technology: Named) => void;
  /** What the page has to say of it, before everything that is always so. */
  children?: ReactNode;
}

/** What it does by itself, beside what its row says of that. A line that is of no use to the faction stands only here. */
const ownParts = ({ effects, gives }: Technology, player: Player, isSaid: boolean) => ({
  effects: isSaid ? effects.filter((line) => !isOfUse(player, [], yieldsIn(line))) : effects,
  gives: isSaid ? [] : gives,
});

const playerFor = ({ faction, cities }: Pick<TechnologyDetailsProps, "faction" | "cities">) => playerOf(faction, cities?.districts ?? []);

/** Whether there is something for the middle: what a technology opens, or does by itself. */
export function hasMore(props: Pick<TechnologyDetailsProps, "technology" | "faction" | "cities" | "said">): boolean {
  const { effects, gives } = ownParts(props.technology, playerFor(props), props.said === "everything");
  return props.technology.unlocks.length + effects.length + gives.length > 0;
}

/** What a technology is, under its row: its picture and its story, what it opens, and the facts. */
export function TechnologyDetails(props: TechnologyDetailsProps) {
  const { technology, units, plan, said, note, children } = props;
  const [first, second] = inPageOrder(technology.unlocks);
  // The sign of one form does not stand for several.
  const picture = first && !(second && isEvolution(first)) && unlockIcon(first, units);
  return (
    <>
      <div className={styles.look}>
        {!said && (
          <div>
            <h2>{technology.ref.name}</h2>
            {note && <small>{note}</small>}
          </div>
        )}
        {picture && <Drawing {...picture} />}
        {technology.lore && (
          <p className={styles.lore}>
            <GameText text={technology.lore} />
          </p>
        )}
        {plan && isFor(technology, plan.faction) && <InPlan technology={technology.ref} plan={plan} />}
      </div>
      {hasMore(props) && <WhatItDoes {...props} />}
      <div>
        {children}
        <TechnologyFacts {...props} />
        <ForModders thing={technology} />
      </div>
    </>
  );
}

function WhatItDoes(props: TechnologyDetailsProps) {
  const { technology, cities, units, said } = props;
  const player = playerFor(props);
  const unlocks = inPageOrder(technology.unlocks);
  const forms = unlocks.filter(isEvolution);
  const own = ownParts(technology, player, said === "everything");
  const contentOf = (unlock: Unlock) => {
    const { opens, thing, name, text } = unlock;
    if (opens === "build" && thing?.kind !== "unit") return <OpenedBuilding thing={thing!} cities={cities} player={player} />;
    return (
      <>
        <h3>{thing ? <ThingLink thing={thing} /> : name}</h3>
        {text && (
          <div>
            <GameText text={text} />
          </div>
        )}
      </>
    );
  };
  return (
    <ul className={styles.unlocks}>
      {own.effects.length + own.gives.length > 0 && (
        <li>
          <div>
            <h3>Effect</h3>
            {own.effects.length > 0 && (
              <Gives
                building={{ effects: own.effects.map((line) => ({ ...line, districts: [] })), givesUnits: [], onlyFor: technology.onlyFor }}
                player={player}
              />
            )}
            {own.gives.map((gift, index) => (
              <div key={index}>
                <GiftName gift={gift} />
              </div>
            ))}
          </div>
        </li>
      )}
      {unlocks
        .filter((unlock) => !isEvolution(unlock))
        .map((unlock, index) => {
          const icon = unlockIcon(unlock, units);
          return (
            <li key={index}>
              {/* The first one is large at the left. */}
              {icon && unlocks.length > 1 && <Icon {...icon} className={styles.sign} />}
              <div>{contentOf(unlock)}</div>
            </li>
          );
        })}
      {forms.length > 0 && <UnitGains units={forms.flatMap(({ thing }) => thing ?? [])} />}
    </ul>
  );
}

function InPlan({ technology, plan }: { technology: Ref; plan: OpenPlan }) {
  if (plan.isStarting(technology)) return <p>Starting technology</p>;
  const step = plan.stepOf(technology);
  return (
    <div className={styles.inPlan}>
      <button onClick={() => (step ? plan.remove(technology) : plan.put(technology))}>{step ? "Remove from the plan" : "Add to the plan"}</button>
      {step?.place && (
        <p>
          Place {step.place}: {step.price === undefined ? "price not known" : science(step.price)}
        </p>
      )}
      {step && !step.place && <p>In the plan, but not counted.</p>}
    </div>
  );
}

function TechnologyFacts(props: TechnologyDetailsProps) {
  const { technology, technologies, units, factions, faction, plan, said, explained, onOpen } = props;
  const { ref, era, field, onlyFor, lowestPrice, requires, excludes, sources } = technology;
  const isSaid = said === "everything";
  const rowSays = use(RowSays);
  const neededBy = technologies.filter((other) => isFor(other, faction) && other.requires.some(({ key }) => key === ref.key));
  const others = (some: Ref[], { inFull, saysWhere }: { inFull?: true; saysWhere?: true } = {}) =>
    some.length > 0 && (
      <ul>
        {some.map((other) => {
          const itself = technologies.find((one) => one.ref.key === other.key);
          const where = [itself?.era && `Era ${itself.era}`, saysWhere && plan && (whereInPlan(plan, other) ?? "not in the plan")];
          return (
            <li key={other.key}>
              <button className="link" onClick={() => onOpen(other)}>
                {other.name}
              </button>
              <span className="muted">{where.filter(Boolean).map((words) => `, ${words}`)}</span>
              {/* What one would have instead, to choose between the two. */}
              {inFull && itself && (
                <div className={styles.instead}>
                  <Unlocks technology={itself} units={units} />
                  <OwnLines technology={itself} faction={faction} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  return (
    <Facts
      facts={[
        ["Era", !isSaid && era],
        // A plan, a phone and a narrow table have no column for it.
        ["Field", !rowSays.has("field") && field],
        ["Faction", onlyFor.length > 0 && !(isSaid && !faction) && whoHas(onlyFor, factions)],
        [
          "Price",
          questOf(technology)?.isGiven ? (
            "None, it is a quest reward"
          ) : (
            <>
              {lowestPrice === undefined ? <NotKnown /> : `From ${science(lowestPrice)}, rises with each technology`}
              {explained && (
                <div>
                  <Link to={explained}>How research works</Link>
                </div>
              )}
            </>
          ),
        ],
        ["Requires", others(requires, { saysWhere: true })],
        ["Exclusive with", others(excludes, { inFull: true })],
        ["Required by", others(neededBy.map((other) => other.ref))],
        [era ? "Other source" : "Source", sources.length > 0 && <FirstWays thing={{ sources }} />],
      ]}
    />
  );
}
