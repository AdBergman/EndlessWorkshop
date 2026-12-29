import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { activeInWords } from "@/game/activeWords";
import type { Item, LootPlace } from "@/game/equipmentTypes";
import { EffectLines, GameText } from "@/game/GameText";
import type { Hero, HeroAttribute } from "@/game/heroTypes";
import { useExtra } from "@/game/load";
import { firstMentions } from "@/game/statusMentions";
import type { Ability, Ref, StatusWords } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import { Drawing, Facts, ForModders, NameAlone } from "@/parts/Opened";
import { RowSays, StandsAlone } from "@/parts/standsAlone";
import styles from "./HeroDetails.module.css";
import { itemAbilityIcon, placeIcon } from "./heroIcons";
import { usualStart, type KnownItem } from "./itemList";
import { isAllInRow } from "./itemPlaces";
import { bonusesOf, colorOf, isShortInRow, rarityOf, typeOf } from "./itemWords";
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
  /** What a heading says for all of its rows, and they do not. */
  inHeading?: Ability[];
  /** The table does not show it. */
  outsideFilters: boolean;
}

/** What an item is, under its row: what it does and where it can come from, as far as the row has no room for it. */
export function ItemDetails({ item, raw, items, heroes, attributes, loot, faction, inHeading = [], outsideFilters }: ItemDetailsProps) {
  const { ref, heroClass, does, sale, onePerEmpire, text } = item;
  const isAlone = use(StandsAlone);
  const rowSays = use(RowSays);
  const statusWords = useExtra<StatusWords>("/statuses") ?? {};
  const isInRow = (ability: Ability) =>
    rowSays.has("does") &&
    !isShortInRow(ability, item) &&
    !inHeading.includes(ability) &&
    // A row names a status and does not say what it does.
    firstMentions(ability.effects, statusWords).size === 0;
  const abilities = does.filter((ability) => !isInRow(ability));
  const numbers = numbersOf(item, attributes);
  const facts: [string, ReactNode][] = [
    // Else they stand in the row above.
    ["Kind", isAlone && `${rarityOf(item)} ${typeOf(item).toLowerCase()}`],
    ["Adds", isAlone && numbers],
    ["Sells for", isAlone && priceInWords(sale)],
    [
      "Where from",
      !(rowSays.has("from") && isAllInRow(item, loot, faction)) && <WhereFrom item={item} items={items} loot={loot} faction={faction} />,
    ],
    ["Worn by", heroClass ? `${plural(heroClass)} only` : "Every class"],
    ["At the start", heroClass && <UsualStart item={item} usual={usualStart(items, heroes, item)} attributes={attributes} />],
    ["Limit", onePerEmpire && "An empire can have only one."],
  ];
  const tale = text && (
    <p className={styles.lore}>
      <GameText text={text} />
    </p>
  );
  return (
    <WithStatusWords lines={abilities.flatMap(({ effects }) => effects)}>
      <NameAlone name={ref.name} isOutside={outsideFilters} />
      <div className={styles.look}>
        <Drawing src={placeIcon(item.type)} color={colorOf(item.rarity)} />
        {abilities.length > 0 && tale}
      </div>
      <div>
        {/* Else nothing would stand here. */}
        {abilities.length === 0 && tale}
        {does.length === 0 && <p className="muted">It has no ability.</p>}
        <SignedList>
          {abilities.map(({ ref: ability, effects, never, active }) => (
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
