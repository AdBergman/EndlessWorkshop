import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { HeroAttribute } from "@/game/heroTypes";
import { NotKnown } from "@/game/NotKnown";
import type { FoundIn } from "@/game/sentences";
import type { Ability, Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { AtMostThree } from "./AtMostThree";
import { shortName } from "./columns";
import columnStyles from "./columns.module.css";
import styles from "./itemColumns.module.css";
import { isOnlyForOthers, onlyFrom, type KnownItem } from "./itemList";
import { bonusesOf, type Bonus, type ItemType } from "./itemWords";
import { Rarity } from "./Rarity";
import { WhatItDoes } from "./WhatItDoes";
import { whereInWords } from "./itemPlaces";

interface ColumnNeeds extends Pick<EquipmentAnswer, "loot"> {
  /** Those in the table. */
  shown: KnownItem[];
  attributes: HeroAttribute[];
  faction?: Ref;
  /** What every item of a type does: its heading says it. */
  shared: Map<ItemType, Ability[]>;
  /** Where the search has found something. */
  foundIn: FoundIn[];
  onPhone: boolean;
  onOpen: (item: Ref) => void;
}

export function itemColumns(needs: ColumnNeeds): Column<KnownItem>[] {
  const { shown, attributes, faction, loot, shared, foundIn, onPhone, onOpen } = needs;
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
    highestFirst: true,
    sortValue: (item) => item.range,
    cell: (item) => item.range,
  };
  return [
    {
      id: "name",
      title: "Item",
      wraps: 160,
      sortValue: (item) => item.ref.name,
      cell: (item) => (
        <div className={columnStyles.name}>
          <button data-opens onClick={() => onOpen(item.ref)}>
            {item.ref.name}
          </button>
          <small>
            <Rarity item={item} />
          </small>
        </div>
      ),
    },
    ...numbers.map(({ number, name }): Column<KnownItem> => ({
      id: number,
      title: name,
      short: shortName(name),
      numeric: true,
      highestFirst: true,
      sortValue: ({ bonus }) => bonus[number],
      cell: (item) => bonusesOf(item, attributes).find((bonus) => bonus.number === number)?.amount,
    })),
    ...(shown.some((item) => item.range !== undefined) ? [range] : []),
    {
      id: "does",
      title: "What it does",
      wraps: 240,
      place: "text",
      cell: (item) => (
        <WhatItDoes
          item={item}
          numbers={inWords(item)}
          without={isOnlyForOthers(item, faction) ? undefined : shared.get(item.type)}
          attributes={attributes}
          foundIn={foundIn}
        />
      ),
    },
    {
      id: "from",
      title: "Where it can come from",
      wraps: 170,
      leavesBelow: 950,
      cell: (item) =>
        isOnlyForOthers(item, faction) ? (
          onlyFrom([item], ownersOf(item).join(", "))
        ) : (
          <AtMostThree places={whereInWords(item, loot, faction)} />
        ),
    },
    {
      id: "sale",
      title: "Sells for",
      numeric: true,
      highestFirst: true,
      place: "top",
      sortValue: ({ sale }) => sale?.dust,
      cell: ({ sale }) => {
        if (!sale) return <span className="muted">Cannot be sold</span>;
        return sale.dust === null ? <NotKnown /> : <span className={styles.price}>{sale.dust.toLocaleString("en")} Dust</span>;
      },
    },
  ];
}

const ownersOf = ({ sources }: KnownItem) => [...new Set(sources.flatMap(({ onlyFor }) => onlyFor.map(({ name }) => name)))].sort();
