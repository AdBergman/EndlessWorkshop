import type { ReactNode } from "react";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines, GameText } from "@/game/GameText";
import { unitClassIcon } from "@/game/icons";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Ref, Source, Unit, UnitClass } from "@/game/types";
import { InspectorSection } from "@/parts/Inspector";
import { PathAndPrice } from "./PathAndPrice";
import type { PathUnit } from "./paths";
import { relatedTo, sourcesOf, wayOf } from "./unitList";
import { CombatValue, Critical, Upkeep } from "./values";
import { damage, eraInWords, stepInWords } from "./words";
import styles from "./UnitInspector.module.css";

interface UnitInspectorProps {
  unit: PathUnit;
  units: PathUnit[];
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  /** See UnitsAnswer. */
  criticalDamagePercent: number | null;
  /** The Era of the filters. */
  era?: number;
  /** How to get it stands before what it does in a fight, or the other way round. */
  gettingFirst: boolean;
  /** Said when the unit is not in the table beside it. */
  outsideFilters: boolean;
  picked: boolean;
  /** Undefined when the comparison is full. */
  onPick?: () => void;
  onOpen: (unit: Ref) => void;
  /** Shows every unit that shares an ability or a way to get it. */
  onShowSharing: (ref: Ref) => void;
  /** Only for a unit that has a place in the tree. */
  onShowTree?: () => void;
}

export function UnitInspector(props: UnitInspectorProps) {
  const { unit, units, classes, era, gettingFirst, outsideFilters, picked, onPick, onOpen, onShowSharing, onShowTree } = props;
  const sharing = (thing: Ref) => (
    <Sharing
      count={units.filter((other) => relatedTo(other).some((own) => own.key === thing.key)).length}
      thing={thing}
      onShow={() => onShowSharing(thing)}
    />
  );
  const after = units.filter((other) => other.evolvesFrom?.key === unit.ref.key).map((other) => other.ref);
  const abilities = unit.abilities.map((ref) => ({ ref, effects: [], ...props.abilities.get(ref.key) }));
  const unitClass = classes.find((one) => one.ref.key === unit.unitClass.key);

  const getting = (
    <>
      <PathAndPrice unit={unit} era={era} after={after} onOpen={onOpen} onShowTree={onShowTree} />
      <Sources unit={unit} sharing={sharing} />
    </>
  );
  return (
    <>
      <UnitHeading unit={unit} />
      {outsideFilters && <small>Outside the current filters</small>}
      <Stats unit={unit} criticalDamagePercent={props.criticalDamagePercent} />
      <button className={styles.pick} disabled={!onPick} onClick={onPick}>
        {picked ? "Remove from comparison" : onPick ? "+ Compare" : "The comparison is full"}
      </button>
      {gettingFirst && getting}
      <Abilities abilities={abilities.filter((ability) => !ability.ofClass)} sharing={sharing} />
      {unitClass && <ClassEffects unitClass={unitClass} abilities={abilities.filter((ability) => ability.ofClass)} />}
      {!gettingFirst && getting}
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

function UnitHeading({ unit }: { unit: PathUnit }) {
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
          {unit.unitClass.name} · {stepInWords(unit.tier)}
        </small>
        <small>
          {eraInWords(unit)} · Upkeep <Upkeep unit={unit} />
        </small>
      </div>
    </div>
  );
}

function Stats({ unit, criticalDamagePercent }: { unit: Unit; criticalDamagePercent: number | null }) {
  const stats: [string, ReactNode][] = [
    ["Health", <CombatValue unit={unit} of={(combat) => combat.health} />],
    ["Damage", <CombatValue unit={unit} of={damage} />],
    ["Defense", <CombatValue unit={unit} of={(combat) => combat.defense} />],
    ["Critical", <CombatValue unit={unit} of={(combat) => <Critical combat={combat} percent={criticalDamagePercent} />} />],
    ["Range", unit.range],
    ["Move", <CombatValue unit={unit} of={(combat) => combat.movement} />],
  ];
  return (
    <dl className={styles.stats}>
      {stats.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Abilities({ abilities, sharing }: { abilities: Ability[]; sharing: (thing: Ref) => ReactNode }) {
  if (abilities.length === 0) return null;
  return (
    <InspectorSection title="Abilities">
      <ul className={styles.list}>
        {abilities.map(({ ref, effects }) => (
          <li key={ref.key}>
            <strong>{ref.name}</strong>
            {sharing(ref)}
            <EffectLines effects={effects} />
          </li>
        ))}
      </ul>
    </InspectorSection>
  );
}

/** What the class does, said once: some abilities only repeat it, in the same words or in others. */
function ClassEffects({ unitClass, abilities }: { unitClass: UnitClass; abilities: Ability[] }) {
  const names = [...new Set(abilities.map((ability) => `"${ability.ref.name}"`))];
  return (
    <InspectorSection title={`Every ${unitClass.ref.name} unit`}>
      <EffectLines effects={unitClass.effects} />
      {names.length > 0 && (
        <small className={styles.also}>
          also listed as the {names.length === 1 ? "ability" : "abilities"} {names.join(" and ")}
        </small>
      )}
    </InspectorSection>
  );
}

function Sources({ unit, sharing }: { unit: Unit; sharing: (thing: Ref) => ReactNode }) {
  const sources = sourcesOf(unit);
  if (sources.length === 0) return null;
  return (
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
  );
}

function SourceLine({ source, unit }: { source: Source; unit: Unit }) {
  // That a unit of the Tahuks is for the Tahuks goes without saying.
  const isForOthers = source.onlyFor.some((faction) => faction.key !== unit.faction?.key);
  const details = [
    source.step && `step ${source.step}`,
    source.era && `Era ${source.era}`,
    source.opens === "build" && "lets you recruit it",
    source.opens === "evolution" && "lets you specialize into it",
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
