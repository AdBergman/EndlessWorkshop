import type { ReactNode } from "react";
import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { HeroAttribute } from "@/game/heroTypes";
import { NotKnown } from "@/game/NotKnown";
import { dust } from "@/game/price";
import type { FoundIn } from "@/game/sentences";
import { ShortPrice } from "@/game/ShortPrice";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { Hint } from "@/parts/Hint";
import { RowName } from "@/parts/RowName";
import { shortName } from "./columns";
import columnStyles from "./columns.module.css";
import { placeIcon } from "./heroIcons";
import { ItemAbilities } from "./ItemAbilities";
import { isOnlyForOthers, onlyFrom, type KnownItem } from "./itemList";
import { placesOf, shortened, type Place } from "./itemPlaces";
import { bonusesOf, colorOf, rarityOf, typeOf, type Bonus } from "./itemWords";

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
      className: columnStyles.item,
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
      className: columnStyles.attribute,
      numeric: true,
      sortValue: ({ bonus }) => bonus[number],
      cell: (item) => bonusesOf(item, attributes).find((bonus) => bonus.number === number)?.amount,
    })),
    ...(shown.some((item) => item.range !== undefined) ? [range] : []),
    {
      id: "does",
      title: "Abilities",
      className: columnStyles.afterNumbers,
      wraps: 200,
      place: "text",
      cell: (item) => <ItemAbilities item={item} numbers={inWords(item)} without={saidOf(item)} foundIn={foundIn} />,
    },
    {
      id: "from",
      title: "Source",
      wraps: 165,
      leavesBelow: 955,
      cell: (item) => (isOnlyForOthers(item, faction) ? onlyFrom([item], ownersOf(item).join(", ")) : someOf(placesOf(item, loot, faction))),
    },
    {
      id: "sale",
      title: "Sell price",
      numeric: true,
      wraps: 76,
      place: "top",
      className: columnStyles.sale,
      sortValue: ({ sale }) => sale?.dust,
      cell: ({ sale }) => {
        if (!sale) return <span className="muted">Cannot be sold</span>;
        return sale.dust === null ? <NotKnown /> : <ShortPrice costs={[{ currency: dust, amount: sale.dust }]} neverNamed />;
      },
    },
  ];
}

const ownersOf = ({ sources }: KnownItem) => [...new Set(sources.flatMap(({ onlyFor }) => onlyFor.map(({ name }) => name)))].sort();

/** The details have all of them. */
function someOf(places: Place[]) {
  const { first, more } = shortened(places);
  const lines = (some: Place[], end?: ReactNode) =>
    some.map(({ before, thing, after }, index) => (
      <div key={index}>
        {before}
        {thing && <ThingLink thing={thing} />}
        {after}
        {index === some.length - 1 && end}
      </div>
    ));
  if (more === 0) return lines(first);
  return lines(
    first,
    <>
      {" "}
      <Hint content={lines(places)}>
        <span className="muted">(and&nbsp;{more}&nbsp;more)</span>
      </Hint>
    </>,
  );
}
