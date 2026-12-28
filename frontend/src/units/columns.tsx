import type { ReactNode } from "react";
import { AbilityName } from "@/game/AbilityName";
import { FactionDot } from "@/game/FactionDot";
import { unitClassIcon } from "@/game/icons";
import { sourcesOf, wayOf } from "@/game/sources";
import type { Ref } from "@/game/types";
import type { Ability, Combat, Unit } from "@/game/unitTypes";
import { NameCell, type Column } from "@/parts/DataTable";
import { eraOf, type PathUnit } from "./paths";
import { Critical, Price, ShortEra } from "./values";
import { damage } from "./words";

export type RosterTab = "combat" | "recruitment" | "abilities";

const faction: Column<PathUnit> = {
  id: "faction",
  title: "Faction",
  place: "top",
  wraps: 120,
  sortValue: (unit) => unit.faction?.name,
  cell: (unit) =>
    unit.faction && (
      <>
        <FactionDot faction={unit.faction} />
        {unit.faction.name}
      </>
    ),
};

const unitClass: Column<PathUnit> = {
  id: "class",
  title: "Class",
  // The first to go: the icon beside the name says it too.
  leavesBelow: 933,
  sortValue: (unit) => unit.unitClass.name,
  cell: (unit) => unit.unitClass.name,
};

const step: Column<PathUnit> = {
  id: "tier",
  title: "Step",
  sortValue: (unit) => unit.tier,
  cell: (unit) => unit.tier || "Base",
};

const era: Column<PathUnit> = {
  id: "era",
  title: "Era",
  place: "value",
  sortValue: eraOf,
  cell: (unit) => <ShortEra unit={unit} />,
};

/** The game file says nothing about the fight of some units. */
const unlessKnown = (words: string) => (unit: Unit) => (unit.combat ? undefined : words);

/** A column with one value from the fight. */
const fight = (
  id: string,
  title: string,
  sortValue: (combat: Combat) => number,
  cell: (combat: Combat) => ReactNode = sortValue,
): Column<PathUnit> => ({
  id,
  title,
  numeric: true,
  sortValue: (unit) => unit.combat && sortValue(unit.combat),
  cell: (unit) => unit.combat && cell(unit.combat),
  unknown: unlessKnown("Not known"),
});

// By the lower end of the range, then by the upper one.
const damageColumn = fight("damage", "Damage", (combat) => combat.damageMin + combat.damageMax / 10000, damage);

const move = fight("move", "Move", (combat) => combat.movement);

/** How wide each value has to be on a phone of 360 pixels. A wider one gives them more in the same proportion. */
const shares: Record<string, number> = { era: 47, health: 40, damage: 61, defense: 49, critical: 45, range: 37, move: 29 };

const combat = [
  era,
  ...[
    fight("health", "Health", (combat) => combat.health),
    damageColumn,
    fight("defense", "Defense", (combat) => combat.defense),
    fight("critical", "Critical", (combat) => combat.criticalChance, (combat) => <Critical combat={combat} />),
  ].map((column) => ({ ...column, unknown: unlessKnown("Fight values not known") })),
  {
    id: "range",
    title: "Range",
    numeric: true,
    sortValue: (unit) => unit.range,
    cell: (unit) => unit.range,
  } satisfies Column<PathUnit>,
  move,
].map((column): Column<PathUnit> => ({ ...column, place: "value", share: shares[column.id] }));

const recruitment = (chosenEra: number | undefined): Column<PathUnit>[] => [
  { ...era, share: 1.4 },
  // Prices in different currencies have no order.
  {
    id: "price",
    title: "Price",
    wraps: 170,
    place: "value",
    share: 5,
    cell: (unit) => <Price unit={unit} era={chosenEra} />,
  },
  {
    id: "source",
    title: "How to get it",
    wraps: 110,
    place: "text",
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
  {
    id: "from",
    title: "From",
    wraps: 100,
    leavesBelow: 880,
    sortValue: (unit) => unit.evolvesFrom?.name,
    cell: (unit) => unit.evolvesFrom?.name,
  },
  {
    id: "upkeep",
    title: "Upkeep",
    numeric: true,
    place: "value",
    sortValue: (unit) => unit.upkeep,
    cell: (unit) => unit.upkeep,
    unknown: (unit) => (unit.upkeep === null ? "Not known" : undefined),
  },
];

/** Short, for the table: the name of a technology, and of anything else what it is. The inspector says all. */
function firstSourceInWords(unit: Unit): string {
  const source = sourcesOf(unit).at(0);
  if (!source) return "";
  return (source.way === "technology" && source.from?.name) || wayOf(source);
}

const abilities = (known: Map<string, Ability>): Column<PathUnit>[] => [
  { ...era, share: 1.4 },
  {
    id: "abilities",
    title: "Abilities",
    wraps: 200,
    place: "value",
    share: 6,
    cell: (unit) =>
      unit.abilities
        .filter((ability) => !known.get(ability.key)?.ofClass)
        .map((ability, index) => (
          <span key={ability.key}>
            {index > 0 && " · "}
            <AbilityName ability={ability} effects={known.get(ability.key)?.effects ?? []} />
          </span>
        )),
  },
  damageColumn,
  move,
];

interface ColumnNeeds {
  abilities: Map<string, Ability>;
  /** Prices are those of this Era. */
  era?: number;
  picked: string[];
  /** Undefined for a unit that cannot be picked, because the comparison is full. */
  onPick: (unit: Unit) => (() => void) | undefined;
  onOpen: (unit: Ref) => void;
}

export function unitColumns(tab: RosterTab, needs: ColumnNeeds): Column<PathUnit>[] {
  const ownColumns = {
    combat: [step, ...combat],
    recruitment: [step, ...recruitment(needs.era)],
    abilities: abilities(needs.abilities),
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
          iconName={unit.unitClass.name}
          picked={needs.picked.includes(unit.ref.key)}
          onPick={needs.onPick(unit)}
          onOpen={() => needs.onOpen(unit.ref)}
        />
      ),
    },
    faction,
    { ...unitClass, ...(tab === "recruitment" && { leavesBelow: 1100 }) },
    ...ownColumns[tab],
  ];
}
