import type { CSSProperties } from "react";
import { FactionDot } from "@/game/FactionDot";
import { unitClassIcon } from "@/game/icons";
import { NotKnown } from "@/game/NotKnown";
import type { Ability, Ref, Unit } from "@/game/types";
import { NameCell, type Column } from "@/parts/DataTable";
import { AbilityName } from "./AbilityName";
import { CombatValue } from "./CombatValue";
import { sourcesOf, wayOf } from "./unitList";
import { available, damage, firstPriceInWords } from "./values";
import styles from "./UnitsPage.module.css";

export type RosterTab = "combat" | "recruitment" | "abilities";

const move: Column<Unit> = {
  id: "move",
  title: "Move",
  numeric: true,
  sortValue: (unit) => unit.combat?.movement,
  cell: (unit) => <CombatValue unit={unit} of={(combat) => combat.movement} />,
};

const damageColumn: Column<Unit> = {
  id: "damage",
  title: "Damage",
  numeric: true,
  // By the lower end of the range, then by the upper one.
  sortValue: (unit) => unit.combat && unit.combat.damageMin + unit.combat.damageMax / 10000,
  cell: (unit) => <CombatValue unit={unit} of={damage} />,
};

const upkeep: Column<Unit> = {
  id: "upkeep",
  title: "Upkeep",
  numeric: true,
  sortValue: (unit) => unit.upkeep,
  cell: (unit) => unit.upkeep ?? <NotKnown />,
};

const recruitment: Column<Unit>[] = [
  {
    id: "era",
    title: "Available",
    sortValue: (unit) => (unit.fromTheStart ? 0 : unit.era),
    cell: (unit) => (unit.fromTheStart ? "Start" : available(unit)),
  },
  // Prices in different currencies have no order.
  { id: "cost", title: "First price", wraps: true, cell: firstPriceInWords },
  {
    id: "source",
    title: "How to get it",
    sortValue: (unit) => firstSourceInWords(unit) || null,
    cell: (unit) => {
      const more = sourcesOf(unit).length - 1;
      return (
        <>
          {firstSourceInWords(unit)} {more > 0 && <span className="muted">+{more}</span>}
        </>
      );
    },
  },
  upkeep,
  { id: "from", title: "From", sortValue: (unit) => unit.evolvesFrom?.name, cell: (unit) => unit.evolvesFrom?.name },
];

/** Short, for the table: the name of a technology, and of anything else what it is. The inspector says all. */
function firstSourceInWords(unit: Unit): string {
  const source = sourcesOf(unit).at(0);
  if (!source) return "";
  return (source.way === "technology" && source.from?.name) || wayOf(source);
}

function combat(mostHealth: number): Column<Unit>[] {
  return [
    {
      id: "health",
      title: "Health",
      numeric: true,
      sortValue: (unit) => unit.combat?.health,
      cell: (unit) => (
        <>
          {unit.combat && (
            <i
              className={styles.bar}
              style={{ "--filled": `${(100 * unit.combat.health) / mostHealth}%` } as CSSProperties}
            />
          )}
          <CombatValue unit={unit} of={(combat) => combat.health} />
        </>
      ),
    },
    damageColumn,
    {
      id: "defense",
      title: "Defense",
      numeric: true,
      sortValue: (unit) => unit.combat?.defense,
      cell: (unit) => <CombatValue unit={unit} of={(combat) => combat.defense} />,
    },
    { id: "range", title: "Range", numeric: true, sortValue: (unit) => unit.range, cell: (unit) => unit.range },
    move,
    upkeep,
  ];
}

const names = (refs: Ref[]) => refs.map((ref) => ref.name).join(" · ");

function abilities(known: Map<string, Ability>): Column<Unit>[] {
  return [
    {
      id: "abilities",
      title: "Abilities",
      sortValue: (unit) => names(unit.abilities) || null,
      cell: (unit) =>
        unit.abilities.map((ability, index) => (
          <span key={ability.key}>
            {index > 0 && " · "}
            <AbilityName ability={ability} effects={known.get(ability.key)?.effects ?? []} />
          </span>
        )),
    },
    move,
    damageColumn,
  ];
}

interface ColumnNeeds {
  units: Unit[];
  abilities: Map<string, Ability>;
  picked: string[];
  /** Undefined for a unit that cannot be picked, because the comparison is full. */
  onPick: (unit: Unit) => (() => void) | undefined;
  onOpen: (unit: Unit) => void;
}

export function unitColumns(tab: RosterTab, needs: ColumnNeeds): Column<Unit>[] {
  const ownColumns = {
    combat: () => combat(Math.max(1, ...needs.units.map((unit) => unit.combat?.health ?? 0))),
    recruitment: () => recruitment,
    abilities: () => abilities(needs.abilities),
  };
  return [
    {
      id: "name",
      title: "Unit",
      sortValue: (unit) => unit.ref.name,
      cell: (unit) => (
        <NameCell
          name={unit.ref.name}
          of={unit.faction?.name}
          icon={unitClassIcon(unit.unitClass.key)}
          picked={needs.picked.includes(unit.ref.key)}
          onPick={needs.onPick(unit)}
          onOpen={() => needs.onOpen(unit)}
        />
      ),
    },
    {
      id: "faction",
      title: "Faction",
      sortValue: (unit) => unit.faction?.name,
      cell: (unit) =>
        unit.faction && (
          <>
            <FactionDot faction={unit.faction} />
            {unit.faction.name}
          </>
        ),
    },
    {
      id: "class",
      title: "Class",
      sortValue: (unit) => unit.unitClass.name,
      cell: (unit) => unit.unitClass.name,
    },
    { id: "tier", title: "Tier", numeric: true, sortValue: (unit) => unit.tier, cell: (unit) => unit.tier },
    ...ownColumns[tab](),
  ];
}
