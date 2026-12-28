import type { ReactNode } from "react";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines } from "@/game/GameText";
import { HowToGetIt } from "@/game/HowToGetIt";
import { unitClassIcon } from "@/game/icons";
import { Lore } from "@/game/Lore";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Ref } from "@/game/types";
import type { Unit, UnitClass, VeterancyLevel } from "@/game/unitTypes";
import { damage, stepInWords } from "@/game/unitWords";
import { WithStatusWords } from "@/game/WithStatusWords";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { ByVeterancy } from "./ByVeterancy";
import { PathAndPrice } from "./PathAndPrice";
import type { PathUnit } from "./paths";
import { pictureOf } from "./pictures";
import { abilitiesOf, relatedTo } from "./unitList";
import { CombatValue, Critical, Upkeep } from "./values";
import { eraInWords } from "./words";
import styles from "./UnitInspector.module.css";

interface UnitInspectorProps {
  unit: PathUnit;
  units: PathUnit[];
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  /** See UnitsAnswer. */
  criticalDamagePercent: number | null;
  /** See UnitsAnswer. */
  veterancy: VeterancyLevel[] | null;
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
  /** Undefined while the tree is there already. */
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
  const abilities = abilitiesOf(unit, props.abilities);
  const own = abilities.filter((ability) => !ability.ofClass);
  const unitClass = classes.find((one) => one.ref.key === unit.unitClass.key);
  const picture = pictureOf(unit);

  const getting = (
    <>
      <PathAndPrice unit={unit} era={era} after={after} onOpen={onOpen} onShowTree={onShowTree} />
      <HowToGetIt thing={unit} sharing={sharing} />
    </>
  );
  return (
    <WithStatusWords lines={[...own, ...(unitClass ? [unitClass] : [])].flatMap(({ effects }) => effects)}>
      <UnitHeading unit={unit} />
      {outsideFilters && <small>Outside the current filters</small>}
      <div className={picture && styles.withPicture}>
        {/* With its key, or the picture of the unit before would stay until this one has come. */}
        {picture && <img key={picture} src={picture} alt="" width={300} height={250} />}
        <Stats unit={unit} criticalDamagePercent={props.criticalDamagePercent} />
      </div>
      <button className={styles.pick} disabled={!onPick} onClick={onPick}>
        {picked ? "Remove from comparison" : onPick ? "+ Compare" : "The comparison is full"}
      </button>
      {unit.combat && <ByVeterancy combat={unit.combat} levels={props.veterancy} />}
      {gettingFirst && getting}
      <Abilities abilities={own} sharing={sharing} />
      {unitClass && <ClassEffects unitClass={unitClass} abilities={abilities.filter((ability) => ability.ofClass)} />}
      {!gettingFirst && getting}
      <Lore text={unit.lore} />
    </WithStatusWords>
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
      <InspectorList>
        {abilities.map(({ ref, effects, never }) => (
          <li key={ref.key}>
            <strong>{ref.name}</strong>
            {sharing(ref)}
            <EffectLines effects={effects} never={never} />
          </li>
        ))}
      </InspectorList>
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

function Sharing({ count, thing, onShow }: { count: number; thing: Ref; onShow: () => void }) {
  if (count < 2) return null;
  return (
    <button className={`quiet ${styles.sharing}`} onClick={onShow} aria-label={`Show the ${count} units with ${thing.name}`}>
      {count} units ↗
    </button>
  );
}
