import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { activeInWords } from "@/game/activeWords";
import type { Item, LootPlace } from "@/game/equipmentTypes";
import { EffectLines, GameText } from "@/game/GameText";
import type { Hero, HeroAttribute } from "@/game/heroTypes";
import { Facts, ForModders, NameAlone, ValuesInFiles } from "@/game/Opened";
import type { Ref } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import { RowSays, StandsAlone } from "@/parts/standsAlone";
import styles from "./HeroDetails.module.css";
import { itemAbilityIcon, placeIcon } from "./heroIcons";
import { usualStart, type KnownItem } from "./itemList";
import { isAllInRow } from "./itemPlaces";
import { bonusesOf, colorOf, growsInWords, rarityOf, typeOf } from "./itemWords";
import { Signed, SignedList } from "./Signed";
import { WhereFrom } from "./WhereFrom";
import { plural } from "./words";

interface ItemDetailsProps {
  item: KnownItem;
  /** As the answer has it. */
  raw: Item;
  items: KnownItem[];
  heroes: Hero[];
  attributes: HeroAttribute[];
  loot: LootPlace[];
  faction?: Ref;
  /** The table does not show it. */
  outsideFilters: boolean;
}

/** What an item is, under its row: what its abilities do, and where it can come from as far as the row has no room for it. */
export function ItemDetails({ item, raw, items, heroes, attributes, loot, faction, outsideFilters }: ItemDetailsProps) {
  const { ref, heroClass, does, sale, onePerEmpire, text } = item;
  const isAlone = use(StandsAlone);
  const rowSays = use(RowSays);
  const numbers = numbersOf(item, attributes);
  const facts: [string, ReactNode][] = [
    // Else they stand in the row above.
    ["Type", isAlone && `${rarityOf(item)} ${typeOf(item).toLowerCase()}`],
    ["Bonus", isAlone && numbers],
    ["Sell price", isAlone && priceInWords(sale)],
    [
      "Source",
      !(rowSays.has("from") && isAllInRow(item, loot, faction)) && <WhereFrom item={item} items={items} loot={loot} faction={faction} />,
    ],
    ["Class", heroClass ? `${plural(heroClass)} only` : "Every class"],
    ["Starting item", heroClass && <UsualStart item={item} usual={usualStart(items, heroes, item)} attributes={attributes} />],
    ["Limit", onePerEmpire && "One per empire"],
  ];
  return (
    <WithStatusWords lines={does.flatMap(({ effects }) => effects)}>
      <NameAlone name={ref.name} icon={{ src: placeIcon(item.type), color: colorOf(item.rarity) }} isOutside={outsideFilters} />
      <div>
        {does.length === 0 && <p className="muted">No ability</p>}
        <div className={does.length > 1 ? styles.columns : undefined}>
          <SignedList>
            {does.map(({ ref: ability, effects, never, active }) => (
              <Signed key={ability.key} icon={itemAbilityIcon(ability.key)} title={ability.name}>
                {active && (
                  <small className={styles.used}>
                    {["Active", activeInWords(active), growsInWords(active, attributes)].filter(Boolean).join(", ")}
                  </small>
                )}
                <EffectLines effects={effects} never={never} />
              </Signed>
            ))}
          </SignedList>
        </div>
        {text && (
          <p className={styles.lore}>
            <GameText text={text} />
          </p>
        )}
        <ValuesInFiles thing={raw} />
      </div>
      <div>
        <Facts facts={facts} />
        <ForModders thing={raw} valuesAreApart />
      </div>
    </WithStatusWords>
  );
}

const priceInWords = (sale: Item["sale"]) =>
  !sale ? "Cannot be sold" : sale.dust === null ? "Not known, but it can be sold" : `${sale.dust.toLocaleString("en")} Dust`;

const numbersOf = (item: KnownItem, attributes: HeroAttribute[]) =>
  [...bonusesOf(item, attributes).map(({ amount, name }) => `${amount} ${name}`), item.range && `Range ${item.range}`].filter(Boolean).join(", ");

interface UsualStartProps extends Pick<ItemDetailsProps, "item" | "attributes"> {
  usual?: KnownItem;
}

/** What a hero has in the place of this item, to see what it gains. */
function UsualStart({ item: { ref, heroClass = "" }, usual, attributes }: UsualStartProps) {
  const { addressWith } = useAddress();
  if (!usual) return null;
  const numbers = numbersOf(usual, attributes);
  return (
    <>
      Most {plural(heroClass)} start with{" "}
      {usual.ref.key === ref.key ? (
        "it."
      ) : (
        <>
          <Link to={addressWith({ open: usual.ref.key })}>{usual.ref.name}</Link>
          {numbers && `: ${numbers}`}
        </>
      )}
    </>
  );
}
