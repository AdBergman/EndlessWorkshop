import { FactionDot } from "@/game/FactionDot";
import type { HeroAttribute, HeroesAnswer } from "@/game/heroTypes";
import { heroClassIcon } from "@/game/icons";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { Ref, YieldKind } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { RowButton } from "@/parts/RowButton";
import { placeFirst, usualAttribute, type KnownHero } from "./heroList";
import { InCouncil } from "./InCouncil";
import { waysInWords } from "./words";
import styles from "./columns.module.css";

interface ColumnNeeds extends Pick<HeroesAnswer, "attributes" | "rules"> {
  /** All of them: what is usual does not depend on the filters. */
  heroes: KnownHero[];
  faction?: Ref;
  /** Where the search has found something. */
  foundIn: FoundIn[];
  /** What the player is short of. */
  helps?: YieldKind;
  onOpen: (hero: Ref) => void;
}

export function heroColumns({ heroes, attributes, rules, faction, foundIn, helps, onOpen }: ColumnNeeds): Column<KnownHero>[] {
  const usual = usualAttribute(heroes);
  return [
    {
      id: "name",
      title: "Hero",
      wraps: 150,
      sortValue: (hero) => hero.ref.name,
      cell: (hero) => (
        <div className={styles.name}>
          <RowButton onClick={() => onOpen(hero.ref)}>
            {hero.ref.name}
          </RowButton>
          <small>
            {/* Without a faction the heading of the group says it. */}
            {faction && hero.faction && hero.faction.key !== faction.key && (
              <>
                <FactionDot faction={hero.faction} />
                {hero.faction.name} ·{" "}
              </>
            )}
            {waysInWords(hero, faction).join(" · ")}
          </small>
        </div>
      ),
    },
    {
      id: "class",
      title: "Class",
      place: "top",
      sortValue: (hero) => hero.heroClass,
      cell: (hero) => (
        <div className={styles.class}>
          {heroClassIcon(hero.heroClass) && <img src={heroClassIcon(hero.heroClass)} alt="" />}
          <div>
            {hero.heroClass}
            <small>{hero.unitClass.name}</small>
          </div>
        </div>
      ),
    },
    {
      id: "council",
      title: "In the Council",
      hint: "On Districts, Cities or Units: for each one.",
      wraps: 210,
      place: "text",
      sortValue: (hero) => hero.councilorPlace,
      cell: ({ councilor }) => councilor && <InCouncil councilor={councilor} foundIn={foundIn} helps={helps} />,
    },
    {
      id: "traits",
      title: "Traits",
      hint: rules.havenLevel === null ? undefined : `A Hero needs level ${rules.havenLevel} to build a Haven.`,
      wraps: 150,
      place: "text",
      cell: ({ tellingTraits }) =>
        tellingTraits.length > 0 && (
          <div className={styles.words}>
            <LinesInRow effects={tellingTraits.flatMap(({ effects }) => effects)} helps={helps} asWritten={placeFirst} />
          </div>
        ),
    },
    ...attributes.map((attribute) => attributeColumn(attribute, usual)),
  ];
}

/** "Det.", where a table is narrow. */
export const shortName = (name: string) => (name.length > 7 ? `${name.slice(0, 3)}.` : undefined);

/** Bold what is above the usual number, muted what is below it. */
const attributeColumn = ({ number, ref }: HeroAttribute, usual: number): Column<KnownHero> => ({
  id: number,
  title: ref.name,
  short: shortName(ref.name),
  numeric: true,
  leavesBelow: 950,
  place: "value",
  sortValue: (hero) => hero.withGear[number],
  cell: ({ withGear }) => {
    const amount = withGear[number];
    if (amount > usual) return <strong>{amount}</strong>;
    return amount < usual ? <span className={styles.low}>{amount}</span> : amount;
  },
});
