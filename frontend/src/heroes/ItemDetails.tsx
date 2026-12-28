import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { activeInWords } from "@/game/activeWords";
import type { Item, LootPlace } from "@/game/equipmentTypes";
import { EffectLines, GameText } from "@/game/GameText";
import type { Hero, HeroAttribute } from "@/game/heroTypes";
import type { Ref } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import { Drawing, Facts, ForModders } from "@/parts/Opened";
import styles from "./HeroDetails.module.css";
import { itemAbilityIcon, placeIcon } from "./heroIcons";
import { usualStart, type KnownItem } from "./itemList";
import { bonusesOf, rarityColors, rarityOf, typeOf } from "./itemWords";
import { Signed, SignedList } from "./Signed";
import { growsInWords } from "./WhatItDoes";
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

/** What an item is, under its row: the full words of what it does, and where it can come from. */
export function ItemDetails({ item, raw, items, heroes, attributes, loot, faction, outsideFilters }: ItemDetailsProps) {
  const { ref, heroClass, does, sale, onePerEmpire, text } = item;
  const numbers = numbersOf(item, attributes);
  const facts: [string, ReactNode][] = [
    // Else they stand in the row above.
    ["Adds", outsideFilters && numbers],
    ["Sells for", outsideFilters && priceInWords(sale)],
    ["Where from", <WhereFrom item={item} items={items} loot={loot} faction={faction} />],
    ["Worn by", heroClass ? `${plural(heroClass)} only` : "Every class"],
    ["At the start", heroClass && <UsualStart item={item} usual={usualStart(items, heroes, item)} attributes={attributes} />],
    ["Limit", onePerEmpire && "An empire can have only one."],
  ];
  return (
    <WithStatusWords lines={does.flatMap(({ effects }) => effects)}>
      <div>
        {outsideFilters && (
          <div className={styles.outside}>
            <h2>{ref.name}</h2>
            <p>
              {rarityOf(item)} {typeOf(item).toLowerCase()}
            </p>
            <small>Outside the current filters</small>
          </div>
        )}
        <Drawing src={placeIcon(item.type)} color={rarityColors[item.rarity]} />
        {text && (
          <p className={styles.lore}>
            <GameText text={text} />
          </p>
        )}
      </div>
      <div>
        {does.length === 0 && <p className="muted">It has no ability.</p>}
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
      <div>
        <Facts facts={facts} />
        <ForModders thing={raw} />
      </div>
    </WithStatusWords>
  );
}

const priceInWords = (sale: Item["sale"]) =>
  !sale ? "It cannot be sold." : sale.dust === null ? "Not known. It can be sold." : `${sale.dust.toLocaleString("en")} Dust`;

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
