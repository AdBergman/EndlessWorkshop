import type { ReactNode } from "react";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines, GameText } from "@/game/GameText";
import { unitClassIcon } from "@/game/icons";
import { NotKnown } from "@/game/NotKnown";
import { amountInWords } from "@/game/price";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Cost, EffectLine, Ref, Source, Unit, UnitClass } from "@/game/types";
import { InspectorSection } from "@/parts/Inspector";
import { CombatValue } from "./CombatValue";
import { relatedTo, sourcesOf, wayOf } from "./unitList";
import { available, criticalChance, damage, firstPriceInWords } from "./values";
import styles from "./UnitInspector.module.css";

interface UnitInspectorProps {
  unit: Unit;
  units: Unit[];
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  /** Said when the unit is not in the table beside it. */
  outsideFilters: boolean;
  picked: boolean;
  /** Undefined when the comparison is full. */
  onPick?: () => void;
  onOpen: (unit: Unit) => void;
  /** Shows every unit that shares an ability or a way to get it. */
  onShowSharing: (ref: Ref) => void;
  /** Only for a unit that has a place in the evolution paths. */
  onShowPaths?: () => void;
}

export function UnitInspector(props: UnitInspectorProps) {
  const { unit, units, classes, abilities, outsideFilters, picked, onPick, onOpen, onShowSharing, onShowPaths } = props;
  const before = units.filter((other) => other.ref.key === unit.evolvesFrom?.key);
  const after = units.filter((other) => other.evolvesFrom?.key === unit.ref.key);
  const sources = sourcesOf(unit);
  const classEffects = classes.find((one) => one.ref.key === unit.unitClass.key)?.effects ?? [];
  const sharing = (ref: Ref) => (
    <Sharing count={units.filter((other) => relatedTo(other).some((own) => own.key === ref.key)).length} thing={ref}
      onShow={() => onShowSharing(ref)} />
  );
  return (
    <>
      <UnitHeading unit={unit} />
      {outsideFilters && <small>Outside the current filters</small>}
      <Stats unit={unit} />
      <button className={styles.pick} disabled={!onPick} onClick={onPick}>
        {picked ? "Remove from comparison" : onPick ? "+ Add to comparison" : "The comparison is full"}
      </button>
      {onShowPaths && <button onClick={onShowPaths}>See all evolution paths ↗</button>}
      {before.length > 0 && (
        <InspectorSection title="Evolves from">
          <UnitButtons units={before} onOpen={onOpen} />
        </InspectorSection>
      )}
      {after.length > 0 && (
        <InspectorSection title="Evolves into">
          <UnitButtons units={after} onOpen={onOpen} />
        </InspectorSection>
      )}
      <Prices title="Price to build" costs={unit.costs.filter((cost) => cost.purpose === "recruit")} />
      <Prices title="Price to evolve into it" costs={unit.costs.filter((cost) => cost.purpose === "upgrade")} />
      {sources.length > 0 && (
        <InspectorSection title="How to get it">
          <ul className={styles.list}>
            {sources.map((source, index) => (
              <li key={index}>
                <SourceLine source={source} unit={unit} />
                {source.from && sharing(source.from)}
              </li>
            ))}
          </ul>
        </InspectorSection>
      )}
      {classEffects.length > 0 && (
        <InspectorSection title={unit.unitClass.name}>
          <small>Every unit of this class:</small>
          <EffectLines effects={classEffects} />
        </InspectorSection>
      )}
      {unit.abilities.length > 0 && (
        <InspectorSection title="Abilities">
          <ul className={styles.list}>
            {unit.abilities.map((ability) => (
              <li key={ability.key}>
                <strong>{ability.name}</strong>
                {sharing(ability)}
                <AbilityLines effects={abilities.get(ability.key)?.effects ?? []} classEffects={classEffects} />
              </li>
            ))}
          </ul>
        </InspectorSection>
      )}
      {unit.lore && (
        <InspectorSection title="Lore">
          <p className={styles.lore}>
            <GameText text={unit.lore} />
          </p>
        </InspectorSection>
      )}
    </>
  );
}

/** Some abilities are what the class does, line for line. Those lines are not said twice. */
function AbilityLines({ effects, classEffects }: { effects: EffectLine[]; classEffects: EffectLine[] }) {
  const ofTheClass = new Set(classEffects.map((line) => JSON.stringify(line)));
  if (effects.length > 0 && effects.every((line) => ofTheClass.has(JSON.stringify(line)))) {
    return <p className="muted">Comes with its class, see above.</p>;
  }
  return <EffectLines effects={effects} />;
}

function UnitHeading({ unit }: { unit: Unit }) {
  return (
    <div className={styles.heading}>
      <img src={unitClassIcon(unit.unitClass.key)} alt="" />
      <div>
        <h2>{unit.ref.name}</h2>
        <small>
          {unit.faction && (
            <>
              <FactionDot faction={unit.faction} />
              <ThingLink thing={unit.faction} /> ·{" "}
            </>
          )}
          Tier {unit.tier} · {unit.unitClass.name}
        </small>
      </div>
    </div>
  );
}

function Stats({ unit }: { unit: Unit }) {
  const stats: [string, ReactNode][] = [
    ["Health", <CombatValue unit={unit} of={(combat) => combat.health} />],
    ["Damage", <CombatValue unit={unit} of={damage} />],
    ["Defense", <CombatValue unit={unit} of={(combat) => combat.defense} />],
    ["Move", <CombatValue unit={unit} of={(combat) => combat.movement} />],
    ["Range", unit.range],
    ["Critical", <CombatValue unit={unit} of={criticalChance} />],
    ["Upkeep", unit.upkeep === null ? <NotKnown /> : `${unit.upkeep} Dust`],
    ["Available", available(unit)],
    ["First price", firstPriceInWords(unit)],
  ];
  return (
    <dl className={styles.stats}>
      {stats.map(([name, value]) =>
        // What does not apply is left out.
        value === undefined || value === "" ? null : (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}

function UnitButtons({ units, onOpen }: { units: Unit[]; onOpen: (unit: Unit) => void }) {
  return (
    <div className={styles.buttons}>
      {units.map((unit) => (
        <button key={unit.ref.key} onClick={() => onOpen(unit)}>
          {unit.ref.name} ↗
        </button>
      ))}
    </div>
  );
}

function Prices({ title, costs }: { title: string; costs: Cost[] }) {
  if (costs.length === 0) return null;
  return (
    <InspectorSection title={title}>
      <dl className={styles.prices}>
        {costs.map((cost, index) => (
          <div key={index}>
            <dt>{cost.fromEra ? `From Era ${cost.fromEra}` : "In every Era"}</dt>
            <dd>
              {amountInWords(cost)} <ThingLink thing={cost.currency} />
            </dd>
          </div>
        ))}
      </dl>
    </InspectorSection>
  );
}

function SourceLine({ source, unit }: { source: Source; unit: Unit }) {
  // That a unit of the Tahuks is for the Tahuks goes without saying.
  const isForOthers = source.onlyFor.some((faction) => faction.key !== unit.faction?.key);
  const details = [
    source.step && `step ${source.step}`,
    source.era && `Era ${source.era}`,
    source.opens === "build" && "lets you build it",
    source.opens === "evolution" && "lets you evolve into it",
    isForOthers && `only for ${source.onlyFor.map((faction) => faction.name).join(", ")}`,
    source.sometimes && "in some versions of the quest",
  ].filter(Boolean);
  const name = source.from ? <ThingLink thing={source.from} /> : source.name;
  return (
    <>
      <span className="muted">
        {wayOf(source)}
        {name && ": "}
      </span>
      {name}
      {details.length > 0 && <span className="muted"> · {details.join(" · ")}</span>}
    </>
  );
}

function Sharing({ count, thing, onShow }: { count: number; thing: Ref; onShow: () => void }) {
  if (count < 2) return null;
  return (
    <button className={`quiet ${styles.sharing}`} onClick={onShow} aria-label={`Show the ${count} units with ${thing.name}`}>
      {count} units ↗
    </button>
  );
}
