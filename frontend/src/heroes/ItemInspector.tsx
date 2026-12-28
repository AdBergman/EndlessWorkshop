import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { activeInWords } from "@/game/activeWords";
import type { LootPlace } from "@/game/equipmentTypes";
import { EffectLines } from "@/game/GameText";
import type { Hero, HeroAttribute } from "@/game/heroTypes";
import { Lore } from "@/game/Lore";
import type { Ref } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { fromPanel } from "@/parts/usePanel";
import styles from "./HeroInspector.module.css";
import { usualStart, type KnownItem } from "./itemList";
import { bonusesOf, typeOf } from "./itemWords";
import { Rarity } from "./Rarity";
import { GrowsWith } from "./WhatItDoes";
import { WhereFrom } from "./WhereFrom";
import { plural } from "./words";

interface ItemInspectorProps {
  item: KnownItem;
  items: KnownItem[];
  heroes: Hero[];
  attributes: HeroAttribute[];
  loot: LootPlace[];
  faction?: Ref;
  /** The table does not show it. */
  outsideFilters: boolean;
}

export function ItemInspector({ item, items, heroes, attributes, loot, faction, outsideFilters }: ItemInspectorProps) {
  const { ref, heroClass, range, does, sale, onePerEmpire, text } = item;
  const bonuses = bonusesOf(item, attributes);
  return (
    <WithStatusWords lines={does.flatMap(({ effects }) => effects)}>
      <div className={styles.heading}>
        <div>
          <h2>{ref.name}</h2>
          <small>
            <Rarity item={item} /> · {typeOf(item)}, for {heroClass ? `${plural(heroClass)} only` : "every class"}
          </small>
        </div>
      </div>
      {outsideFilters && <small>Outside the current filters</small>}
      {(bonuses.length > 0 || range !== undefined) && (
        <dl className={styles.numbers}>
          {bonuses.map(({ number, name, amount }) => (
            <div key={number}>
              <dt>{name}</dt>
              <dd>{amount}</dd>
            </div>
          ))}
          {range !== undefined && (
            <div>
              <dt>Range</dt>
              <dd>{range}</dd>
            </div>
          )}
        </dl>
      )}
      <UsualStart item={item} usual={heroClass ? usualStart(items, heroes, item) : undefined} attributes={attributes} />
      {does.length > 0 && (
        <InspectorSection title="What it does">
          <InspectorList>
            {does.map(({ ref: ability, effects, never, active }) => (
              <li key={ability.key}>
                <strong>{ability.name}</strong>
                {active && (
                  <small className={styles.used}>
                    <span className={styles.active}>Active</span> {activeInWords(active)}
                    {active.growsWith?.length !== 0 && " ·"}
                    <GrowsWith active={active} attributes={attributes} />
                  </small>
                )}
                <EffectLines effects={effects} never={never} />
              </li>
            ))}
          </InspectorList>
        </InspectorSection>
      )}
      <WhereFrom item={item} items={items} loot={loot} faction={faction} />
      <InspectorSection title="Sells for">
        <p className={styles.skills}>
          {!sale && "It cannot be sold."}
          {sale?.dust === null && "Not known. It can be sold."}
          {typeof sale?.dust === "number" && (
            <>
              <strong>{sale.dust.toLocaleString("en")} Dust</strong> before the bonuses of your empire. You cannot buy it back.
            </>
          )}
        </p>
        {onePerEmpire && <p className={styles.skills}>An empire can have only one.</p>}
      </InspectorSection>
      <Lore text={text} />
    </WithStatusWords>
  );
}

interface UsualStartProps extends Pick<ItemInspectorProps, "item" | "attributes"> {
  usual?: KnownItem;
}

/** What a hero has in the place of this item, to see what it gains. */
function UsualStart({ item: { ref, heroClass }, usual, attributes }: UsualStartProps) {
  const { addressWith } = useAddress();
  if (!usual || !heroClass) return null;
  const numbers = [...bonusesOf(usual, attributes).map(({ amount, name }) => `${amount} ${name}`), usual.range && `Range ${usual.range}`];
  return (
    <p className={styles.gear}>
      Most {plural(heroClass)} start with{" "}
      {usual.ref.key === ref.key ? (
        "it."
      ) : (
        <>
          <Link to={addressWith({ open: usual.ref.key })} state={fromPanel}>{usual.ref.name}</Link>
          {numbers.some(Boolean) && `: ${numbers.filter(Boolean).join(", ")}`}
        </>
      )}
    </p>
  );
}
