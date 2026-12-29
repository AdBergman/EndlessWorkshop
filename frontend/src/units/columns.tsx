import type { CSSProperties, ReactNode } from "react";
import { Costs } from "@/game/Costs";
import { factionColor } from "@/game/factionColor";
import { unitClassIcon } from "@/game/icons";
import { NoFixedEra } from "@/game/NoFixedEra";
import type { Ability, Ref } from "@/game/types";
import type { Combat, Unit } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import { signed } from "@/game/words";
import type { Column } from "@/parts/DataTable";
import { Icon } from "@/parts/Icon";
import { RowButton } from "@/parts/RowButton";
import { AbilitySigns } from "./AbilitySigns";
import { eraOf, priceAt, priceEra, stepInLine, strokesOf, type PathUnit } from "./paths";
import { Strokes } from "./Strokes";
import { abilitiesOf } from "./unitList";
import { withGained, type Gained } from "./veterancy";
import styles from "./columns.module.css";

interface ColumnNeeds {
  abilities: Map<string, Ability>;
  /** All values are those of the chosen level of veterancy. */
  gained: Gained;
  /** Prices are those of this Era. */
  era?: number;
  /** The rows, where they stand as upgrade lines. Undefined where they are sorted, or where a filter has taken a part of a line away. */
  lines?: PathUnit[];
  /** The rows are of several factions. */
  saysFaction: boolean;
  /** Takes the sorting away. Undefined where there is none. */
  onByLine?: () => void;
  onOpen: (unit: Ref) => void;
}

/** In a cell without room for more. Under the table stands what it means. */
export const unknown = "?";

/** On a phone the numbers of these stand in the opened row. */
const onlyWide = 641;

export function unitColumns({ abilities, gained, era, lines, saysFaction, onByLine, onOpen }: ColumnNeeds): Column<PathUnit>[] {
  /** A number of a unit. In a line it is grey where it is the same as one step before. */
  const number = (
    id: string,
    title: string,
    valueOf: (unit: Unit) => number | null | undefined,
    print: (unit: Unit) => ReactNode = valueOf,
    more?: Partial<Column<PathUnit>>,
  ): Column<PathUnit> => ({
    id,
    title,
    numeric: true,
    leavesBelow: onlyWide,
    sortValue: valueOf,
    cell: (unit) => {
      const before = lines && unit !== unit.line && unit.path.at(-2);
      return before && valueOf(before) === valueOf(unit) ? <span className={styles.same}>{print(unit)}</span> : print(unit);
    },
    ...more,
  });
  /** One from the fight. The game file says nothing about the fight of some units. */
  const fight = (
    id: string,
    title: string,
    valueOf: (combat: Combat) => number,
    print: (combat: Combat) => ReactNode = valueOf,
    more?: Partial<Column<PathUnit>>,
  ) => {
    const inFight = <Value,>(of: (combat: Combat) => Value) => ({ combat }: Unit) => combat ? of(withGained(combat, gained)) : undefined;
    const unlessKnown = ({ combat }: Unit) => (combat ? undefined : id === "move" ? unknown : "Fight values not known");
    return number(id, title, inFight(valueOf), inFight(print), { unknown: unlessKnown, ...more });
  };
  const inPercent = (amount: number) => (amount > 0 ? `+${amount}%` : undefined);
  const isFirst = (unit: PathUnit) => !lines || unit === unit.line;

  return [
    {
      id: "name",
      title: "Unit",
      className: styles.name,
      beside: onByLine && (
        <button className={`link ${styles.byLine}`} onClick={onByLine}>
          By upgrade line
        </button>
      ),
      sortValue: (unit) => unit.ref.name,
      cell: (unit) => (
        <div
          className={styles.unit}
          style={{ "--steps": lines ? stepInLine(unit) : 0, "--tone": factionColor(unit.faction) } as CSSProperties}
        >
          {lines && <Strokes strokes={strokesOf(unit, lines)} />}
          {isFirst(unit) && (
            <span role="img" aria-label={unit.unitClass.name} title={unit.unitClass.name} className={styles.class}>
              <Icon src={unitClassIcon(unit.unitClass.key) ?? ""} />
            </span>
          )}
          <div>
            <RowButton onClick={() => onOpen(unit.ref)}>{unit.ref.name}</RowButton>
            {lines && isFirst(unit) && unit.evolvesFrom && <small>out of the {unit.evolvesFrom.name}</small>}
            {saysFaction && isFirst(unit) && <small>{unit.faction?.name ?? "No faction"}</small>}
          </div>
        </div>
      ),
    },
    fight("health", "Health", ({ health }) => health, undefined, { gained: inPercent(gained.health), leavesBelow: undefined }),
    // By the lower end of the range, then by the upper one.
    fight("damage", "Damage", ({ damageMin, damageMax }) => damageMin + damageMax / 10000, damage, {
      gained: inPercent(gained.damage),
      leavesBelow: undefined,
    }),
    fight("defense", "Defense", ({ defense }) => defense, undefined, { gained: gained.defense > 0 ? signed(gained.defense) : undefined }),
    fight("critical", "Critical", ({ criticalChance }) => criticalChance, critical),
    number("range", "Range", ({ range }) => range),
    fight("move", "Move", ({ movement }) => movement),
    number("upkeep", "Upkeep", ({ upkeep }) => upkeep, undefined, {
      lowestFirst: true,
      unknown: ({ upkeep }) => (upkeep === null ? unknown : undefined),
    }),
    {
      id: "era",
      title: "Era",
      numeric: true,
      lowestFirst: true,
      leavesBelow: onlyWide,
      sortValue: eraOf,
      cell: (unit) => (unit.fromTheStart ? "Start" : (unit.era ?? <NoFixedEra />)),
    },
    // Prices in different currencies have no order.
    {
      id: "price",
      title: "Price",
      className: styles.price,
      numeric: true,
      leavesBelow: 336,
      cell: (unit) => <Costs costs={priceAt(unit, priceEra(unit, era))} isShort />,
    },
    {
      id: "abilities",
      title: "Abilities",
      className: styles.abilities,
      wraps: 100,
      leavesBelow: 861,
      cell: (unit) => <AbilitySigns abilities={abilitiesOf(unit, abilities).filter((ability) => !ability.ofClass)} />,
    },
  ];
}

/** "20%", and 0 where the chance is known to be none. */
export const critical = ({ criticalChance }: Combat) => (criticalChance === 0 ? "0" : `${Number((criticalChance * 100).toFixed(1))}%`);

/** The look of a row: a new line begins with a stroke over it, a sorted table has one over every row. */
export const rowClass = (lines: PathUnit[] | undefined) => (unit: PathUnit) =>
  lines ? (unit === unit.line ? styles.first : styles.later) : styles.flat;
