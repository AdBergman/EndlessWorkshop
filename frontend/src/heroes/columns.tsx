import { Fragment } from "react";
import { Emblem } from "@/game/Emblem";
import type { HeroAttribute, HeroesAnswer } from "@/game/heroTypes";
import { heroClassIcon } from "@/game/icons";
import { joinAlike } from "@/game/joinedLines";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import { wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, YieldKind } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { Hint } from "@/parts/Hint";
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
  onOpen: (hero: Ref) => void;
}

export function heroColumns(needs: ColumnNeeds): Column<KnownHero>[] {
  const { heroes, attributes, faction, isInItsGroup, foundIn, helps, onByFaction, onOpen } = needs;
  const usual = usualAttribute(heroes);
  return [
    {
      id: "name",
      title: "Hero",
      className: styles.hero,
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
        <div className={styles.class}>
          {hero.heroClass} <small className={styles.unitClass}>{hero.unitClass.name}</small>
        </div>
      ),
    },
    ...attributes.map((attribute) => ({
      ...attributeColumn(attribute, usual),
      leavesBelow: 865,
    })),
    {
      id: "council",
      // "Discovery Councilor" is the kind of its effect, and no seat it has to have: the note under the table says so.
      title: "Council",
      className: styles.afterNumbers,
      wraps: 190,
      place: "text",
      sortValue: (hero) => hero.councilorPlace,
      cell: ({ councilor }) => councilor && <InCouncil councilor={councilor} foundIn={foundIn} helps={helps} />,
    },
    {
      id: "traits",
      title: "Traits",
      className: styles.traits,
      wraps: 130,
      place: "text",
      cell: ({ tellingTraits }) =>
        tellingTraits.length > 0 && (
          <LinesInRow effects={joinAlike(tellingTraits.flatMap(({ effects }) => effects))} helps={helps} asWritten={placeFirst} />
        ),
    },
    {
      id: "ways",
      title: "Source",
      wraps: 110,
      place: "text",
      cell: (hero) => (
        <div className={styles.ways}>
          {waysInWords(hero, faction).map((way, index) => (
            <Fragment key={way}>
              {index > 0 && ", "}
              {way.startsWith(draft) ? <Hint content={aboutDrafts}>{way}</Hint> : way}
            </Fragment>
          ))}
        </div>
      ),
    },
  ];
}

export function iconOf({ heroClass }: KnownHero) {
  const src = heroClassIcon(heroClass);
  return src ? { src } : undefined;
}

function Whose({ faction }: { faction: Ref | undefined }) {
  if (!faction) return "No faction";
  return (
    <>
      <Emblem faction={faction} /> <ThingLink thing={faction} />
    </>
  );
}

const draft = wayOf({ way: "draw" });
const aboutDrafts = `${draft}: you pick one of the Heroes on offer. Some technologies and Deeds start one.`;

/** "Determ." and "Resil.", where a table is narrow: no vowel before the dot. */
export const shortName = (name: string) => (name.length > 8 ? `${name.slice(0, 6).replace(/[aeiou]+$/, "")}.` : undefined);

/** Bold what is above the usual number, muted what is below it. */
const attributeColumn = ({ number, ref }: HeroAttribute, usual: number): Column<KnownHero> => ({
  id: number,
  title: ref.name,
  short: shortName(ref.name),
  // Four long titles over four digits would take the room of the effects.
  shortBelow: 1500,
  className: styles.attribute,
  numeric: true,
  place: "value",
  isNamed: true,
  share: ref.name.length + 4,
  sortValue: (hero) => hero.withGear[number],
  cell: ({ withGear }) => {
    const amount = withGear[number];
    if (amount > usual) return <strong>{amount}</strong>;
    return amount < usual ? <span className={styles.low}>{amount}</span> : amount;
  },
});
