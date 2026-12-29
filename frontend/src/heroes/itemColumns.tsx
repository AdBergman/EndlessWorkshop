import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { HeroAttribute } from "@/game/heroTypes";
import { NotKnown } from "@/game/NotKnown";
import type { FoundIn } from "@/game/sentences";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { Hint } from "@/parts/Hint";
import { RowName } from "@/parts/RowName";
import { shortName } from "./columns";
import columnStyles from "./columns.module.css";
import { placeIcon } from "./heroIcons";
import { isOnlyForOthers, onlyFrom, type KnownItem } from "./itemList";
import { mostInRow, placesOf, type Place } from "./itemPlaces";
import { bonusesOf, colorOf, rarityOf, typeOf, type Bonus } from "./itemWords";
import { WhatItDoes } from "./WhatItDoes";
import styles from "./WhatItDoes.module.css";

interface ColumnNeeds extends Pick<EquipmentAnswer, "loot"> {
  /** Those in the table. */
  shown: KnownItem[];
  attributes: HeroAttribute[];
  faction?: Ref;
  /** What the heading above the row says already. Undefined where it does not say the type. */
  saidOf: (item: KnownItem) => Ability[] | undefined;
  /** Where the search has found something. */
  foundIn: FoundIn[];
  onPhone: boolean;
  /** Brings the groups back. Undefined where the rows stand in them. */
  onByType?: () => void;
  onOpen: (item: Ref) => void;
}

export function itemColumns(needs: ColumnNeeds): Column<KnownItem>[] {
  const { shown, attributes, faction, loot, saidOf, foundIn, onPhone, onByType, onOpen } = needs;
  const numbers = [{ number: "defense" as const, name: "Defense" }, ...attributes.map(({ number, ref }) => ({ number, name: ref.name }))];
  /** A phone has no columns for the numbers. Elsewhere only those stand in words that have none. */
  const inWords = (item: KnownItem): Bonus[] => {
    const bonuses = bonusesOf(item, attributes);
    if (!onPhone) return bonuses.filter((bonus) => !numbers.some(({ number }) => number === bonus.number));
    return item.range === undefined ? bonuses : [...bonuses, { number: "range", name: "Range", amount: String(item.range) }];
  };
  const range: Column<KnownItem> = {
    id: "range",
    title: "Range",
    numeric: true,
    leavesBelow: 760,
    sortValue: (item) => item.range,
    cell: (item) => item.range,
  };
  return [
    {
      id: "name",
      title: "Item",
      wraps: 140,
      beside: onByType && (
        <button className={`link ${columnStyles.byGroup}`} onClick={onByType}>
          By type
        </button>
      ),
      sortValue: (item) => item.ref.name,
      cell: (item) => (
        <RowName
          name={item.ref.name}
          icon={{ src: placeIcon(item.type), color: colorOf(item.rarity) }}
          note={saidOf(item) ? rarityOf(item) : `${rarityOf(item)} ${typeOf(item).toLowerCase()}`}
          onOpen={() => onOpen(item.ref)}
        />
      ),
    },
    ...numbers.map(({ number, name }): Column<KnownItem> => ({
      id: number,
      title: name,
      short: shortName(name),
      numeric: true,
      sortValue: ({ bonus }) => bonus[number],
      cell: (item) => bonusesOf(item, attributes).find((bonus) => bonus.number === number)?.amount,
    })),
    ...(shown.some((item) => item.range !== undefined) ? [range] : []),
    {
      id: "does",
      title: "What it does",
      className: `${columnStyles.afterNumbers} ${styles.column}`,
      wraps: 200,
      place: "text",
      cell: (item) => <WhatItDoes item={item} numbers={inWords(item)} without={saidOf(item)} attributes={attributes} foundIn={foundIn} />,
    },
    {
      id: "from",
      title: "Where from",
      wraps: 150,
      leavesBelow: 900,
      cell: (item) => (isOnlyForOthers(item, faction) ? onlyFrom([item], ownersOf(item).join(", ")) : someOf(placesOf(item, loot, faction))),
    },
    {
      id: "sale",
      title: "Sells for",
      numeric: true,
      wraps: 76,
      place: "top",
      sortValue: ({ sale }) => sale?.dust,
      cell: ({ sale }) => {
        if (!sale) return <span className="muted">Cannot be sold</span>;
        return sale.dust === null ? <NotKnown /> : `${sale.dust.toLocaleString("en")}\u00a0Dust`;
      },
    },
  ];
}

const ownersOf = ({ sources }: KnownItem) => [...new Set(sources.flatMap(({ onlyFor }) => onlyFor.map(({ name }) => name)))].sort();

/** The details have all of them. */
function someOf(places: Place[]) {
  const [first, more] = [places.slice(0, mostInRow), places.slice(mostInRow)];
  const lines = (some: Place[]) =>
    some.map(({ before, thing, after }, index) => (
      <div key={index}>
        {before}
        {thing && <ThingLink thing={thing} />}
        {after}
      </div>
    ));
  return (
    <>
      {lines(first)}
      {more.length > 0 && (
        <Hint content={lines(more)}>
          <span className="muted">and {more.length} more</span>
        </Hint>
      )}
    </>
  );
}
