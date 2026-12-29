import type { ReactNode } from "react";
import { Emblem } from "@/game/Emblem";
import type { HeroAttribute, HeroesAnswer } from "@/game/heroTypes";
import { heroClassIcon } from "@/game/icons";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, YieldKind } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { RowName } from "@/parts/RowName";
import { placeFirst, usualAttribute, type KnownHero } from "./heroList";
import { InCouncil } from "./InCouncil";
import { waysInWords } from "./words";
import styles from "./columns.module.css";

interface ColumnNeeds extends Pick<HeroesAnswer, "attributes"> {
  /** All of them: what is usual does not depend on the filters. */
  heroes: KnownHero[];
  /** The chosen one, for which the ways are. */
  faction?: Ref;
  /** The heading above the row says whose it is. */
  isInItsGroup: (hero: KnownHero) => boolean;
  /** Where the search has found something. */
  foundIn: FoundIn[];
  /** What the player is short of. */
  helps?: YieldKind;
  /** Brings the groups back. Undefined where the rows stand in them. */
  onByFaction?: () => void;
  /** The column of the keys is there, too. */
  hasKeys: boolean;
  onOpen: (hero: Ref) => void;
}

export function heroColumns(needs: ColumnNeeds): Column<KnownHero>[] {
  const { heroes, attributes, faction, isInItsGroup, foundIn, helps, onByFaction, hasKeys, onOpen } = needs;
  const usual = usualAttribute(heroes);
  return [
    {
      id: "name",
      title: "Hero",
      wraps: 160,
      beside: onByFaction && (
        <button className={`link ${styles.byGroup}`} onClick={onByFaction}>
          By faction
        </button>
      ),
      sortValue: (hero) => hero.ref.name,
      cell: (hero) => (
        <RowName
          name={hero.ref.name}
          icon={iconOf(hero)}
          note={!isInItsGroup(hero) && <Whose faction={hero.faction} />}
          onOpen={() => onOpen(hero.ref)}
        />
      ),
    },
    {
      id: "class",
      title: "Class",
      wraps: 90,
      place: "top",
      sortValue: (hero) => hero.heroClass,
      cell: (hero) => (
        <>
          {hero.heroClass}
          <small className={styles.unitClass}>{hero.unitClass.name}</small>
        </>
      ),
    },
    ...attributes.map((attribute) => ({
      ...attributeColumn(attribute, usual),
      leavesBelow: 865 + (hasKeys ? keysTake : 0),
    })),
    {
      id: "council",
      title: "In the Council",
      className: styles.afterNumbers,
      wraps: 190,
      place: "text",
      sortValue: (hero) => hero.councilorPlace,
      cell: ({ councilor }) => councilor && <InCouncil councilor={councilor} foundIn={foundIn} helps={helps} />,
    },
    {
      id: "traits",
      title: "Traits",
      wraps: 130,
      place: "text",
      cell: ({ tellingTraits }) =>
        tellingTraits.length > 0 && (
          <LinesInRow effects={tellingTraits.flatMap(({ effects }) => effects)} helps={helps} asWritten={placeFirst} />
        ),
    },
    {
      id: "ways",
      title: "How to get",
      wraps: 110,
      leavesBelow: hasKeys ? 860 : undefined,
      place: "text",
      cell: (hero) => inLines(waysInWords(hero, faction)),
    },
  ];
}

/** In pixels, from the other columns. */
export const keysTake = 150;

export function iconOf({ heroClass }: KnownHero) {
  const src = heroClassIcon(heroClass);
  return src ? { src } : undefined;
}

/** One under the other. */
export const inLines = (words: string[]): ReactNode => words.map((one) => <div key={one}>{one}</div>);

function Whose({ faction }: { faction: Ref | undefined }) {
  if (!faction) return "No faction";
  return (
    <>
      <Emblem faction={faction} /> <ThingLink thing={faction} />
    </>
  );
}

/** "Det.", where a table is narrow. */
export const shortName = (name: string) => (name.length > 6 ? `${name.slice(0, 3)}.` : undefined);

/** Bold what is above the usual number, muted what is below it. */
const attributeColumn = ({ number, ref }: HeroAttribute, usual: number): Column<KnownHero> => ({
  id: number,
  title: ref.name,
  short: shortName(ref.name),
  numeric: true,
  place: "value",
  sortValue: (hero) => hero.withGear[number],
  cell: ({ withGear }) => {
    const amount = withGear[number];
    if (amount > usual) return <strong>{amount}</strong>;
    return amount < usual ? <span className={styles.low}>{amount}</span> : amount;
  },
});
