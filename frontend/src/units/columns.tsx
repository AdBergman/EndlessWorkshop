import type { ReactNode } from "react";
import { FactionDot } from "@/game/FactionDot";
import { unitClassIcon } from "@/game/icons";
import { isUnlock, sourceInWords, sourcesOf } from "@/game/sources";
import type { Ability, Ref } from "@/game/types";
import type { Combat, Unit } from "@/game/unitTypes";
import { damage, stepInWords } from "@/game/unitWords";
import { NameCell, type Column } from "@/parts/DataTable";
import { eraOf, type PathUnit } from "./paths";
import { abilitiesOf } from "./unitList";
import { AbilityNames, Critical, Price, ShortEra } from "./values";
import styles from "./columns.module.css";

export type RosterTab = "combat" | "recruitment" | "abilities";

const faction: Column<PathUnit> = {
  id: "faction",
  title: "Faction",
  place: "top",
  wraps: 105,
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
  wraps: 92,
  sortValue: (unit) => unit.unitClass.name,
  cell: (unit) => unit.unitClass.name,
};

const step: Column<PathUnit> = {
  id: "tier",
  title: "Step",
  wraps: 100,
  // The inspector and the tree say it too.
  leavesBelow: 820,
  sortValue: (unit) => unit.tier,
  cell: (unit) => stepInWords(unit.tier),
};

const era: Column<PathUnit> = {
  id: "era",
  title: "Era",
  wraps: 65,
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
const shares: Record<string, number> = { era: 45, health: 41, damage: 60, defense: 51, critical: 45, range: 40, move: 28 };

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
    sortValue: (unit) => sourcesOf(unit).slice(0, 1).map(sourceInWords).at(0),
    cell: (unit) => {
      const [first, ...others] = sourcesOf(unit);
      if (!first) return null;
      return (
        <>
          {isUnlock(first) && <span className={styles.onPhone}>Unlocked by </span>}
          {sourceInWords(first)} {others.length > 0 && <span className="muted">+{others.length}</span>}
        </>
      );
    },
  },
  {
    id: "from",
    title: "From",
    wraps: 100,
    leavesBelow: 930,
    sortValue: (unit) => unit.evolvesFrom?.name,
    cell: (unit) => unit.evolvesFrom?.name,
  },
  {
    id: "upkeep",
    title: "Upkeep",
    numeric: true,
    lowestFirst: true,
    place: "value",
    sortValue: (unit) => unit.upkeep,
    cell: (unit) => unit.upkeep,
    unknown: (unit) => (unit.upkeep === null ? "Not known" : undefined),
  },
];

const abilities = (known: Map<string, Ability>): Column<PathUnit>[] => [
  { ...era, share: 1.4 },
  {
    id: "abilities",
    title: "Abilities",
    wraps: 200,
    place: "value",
    share: 6,
    cell: (unit) => <AbilityNames abilities={abilitiesOf(unit, known).filter((ability) => !ability.ofClass)} />,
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
    { ...unitClass, ...(tab === "recruitment" && { leavesBelow: 1160 }) },
    ...ownColumns[tab],
  ];
}
