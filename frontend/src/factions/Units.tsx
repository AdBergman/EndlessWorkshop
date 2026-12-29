import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";
import type { UnitRow } from "@/game/factionTypes";
import { useExtra } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { Combat, UnitsAnswer } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import { DataTable, type Column } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import { pictureOfLine } from "@/units/pictures";
import { useLinkTo } from "./useLinkTo";
import { stepFor, When } from "./When";
import styles from "./Units.module.css";

interface Form {
  unit: UnitRow;
  next: Form[];
}

interface UnitsProps {
  units: UnitRow[];
  /** What opens some of them. */
  faction: ComponentProps<typeof When>["faction"];
}

/** Every unit that is recruited, with all that it can become. */
export function Units({ units, faction }: UnitsProps) {
  const linkTo = useLinkTo();
  const isPhone = useMedia(phone);
  // The same numbers as on Units, from the same answer. A phone has no room for them.
  const known = useExtra<UnitsAnswer>(isPhone ? undefined : "/units");
  const forms = formsOf(units);
  /** Empty while the answer is on the way, and without it. */
  const inFight = (id: string, title: string, of: (combat: Combat) => ReactNode): Column<Form> => ({
    id,
    title,
    numeric: true,
    leavesBelow: 960,
    cell: ({ unit }) => {
      const its = known?.units.find(({ ref }) => ref.key === unit.ref.key);
      return its && (its.combat ? of(its.combat) : <NotKnown />);
    },
  });
  const columns: Column<Form>[] = [
    {
      id: "name",
      title: "Unit",
      wraps: 230,
      cell: ({ unit: { ref, unitClass } }) => <Name link={linkTo(ref)} name={ref.name} unitClass={unitClass.name} picture={pictureOfLine(ref.key)} />,
    },
    { id: "health", title: "Health", numeric: true, place: "value", cell: ({ unit }) => unit.health ?? <NotKnown /> },
    inFight("damage", "Damage", damage),
    inFight("defense", "Defense", ({ defense }) => defense),
    inFight("move", "Move", ({ movement }) => movement),
    { id: "when", title: "You can recruit it", wraps: 150, place: "value", cell: ({ unit }) => <When unit={unit} faction={faction} /> },
    { id: "next", title: "It can become", wraps: 320, place: "text", cell: (form) => <Next of={form} faction={faction} named={stepFor(form.unit.ref, faction.gauges)?.place} /> },
  ];
  return <DataTable label="Units" columns={columns} rows={forms} rowKey={({ unit }) => unit.ref.key} hasKeys empty={null} />;
}

/** What each of them becomes comes after it, those from the start first. */
function formsOf(units: UnitRow[], before?: UnitRow): Form[] {
  const isNext = ({ evolvesFrom }: UnitRow) =>
    before ? evolvesFrom?.key === before.ref.key : !units.some(({ ref }) => ref.key === evolvesFrom?.key);
  const when = ({ fromTheStart, era = 99 }: UnitRow) => (fromTheStart ? 0 : era);
  return units
    .filter(isNext)
    .toSorted((a, b) => when(a) - when(b))
    .map((unit) => ({ unit, next: formsOf(units, unit) }));
}

interface NameProps {
  link: ReturnType<ReturnType<typeof useLinkTo>>;
  name: string;
  unitClass: string;
  /** Undefined where the site has none. */
  picture?: string;
}

const Name = ({ link, name, unitClass, picture }: NameProps) => (
  <div className={styles.unit}>
    {picture && <img src={picture} alt="" width={72} height={60} loading="lazy" />}
    <div>
      <Link data-opens {...link}>
        {name}
      </Link>
      <small>{unitClass}</small>
    </div>
  </div>
);

/** One under the other, and what comes of each of them under it. */
function Next({ of: { unit: before, next }, faction, named }: { of: Form; faction: UnitsProps["faction"]; named?: string }) {
  if (next.length === 0) return null;
  return (
    <ul className={styles.next}>
      {next.map((form) => {
        const { ref, unitClass, health } = form.unit;
        return (
          <li key={ref.key}>
            <ThingLink thing={ref} />
            <span className="muted">
              {unitClass.key !== before.unitClass.key && `, ${unitClass.name}`}, {health === null ? "Health not known" : `${health} Health`},{" "}
              <When unit={form.unit} faction={faction} named={named} />
            </span>
            <Next of={form} faction={faction} named={named} />
          </li>
        );
      })}
    </ul>
  );
}
