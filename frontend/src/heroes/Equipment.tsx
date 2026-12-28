import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { HeroesAnswer } from "@/game/heroTypes";
import { LinesInRow } from "@/game/LinesInRow";
import { useAnswer } from "@/game/load";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import type { Ability } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import { DataTable } from "@/parts/DataTable";
import { HowItWorks } from "@/parts/HowItWorks";
import { Inspector } from "@/parts/Inspector";
import { sorted, sortingFrom } from "@/parts/sorted";
import page from "@/parts/TablePage.module.css";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanel } from "@/parts/usePanel";
import styles from "./Heroes.module.css";
import { HowEquipmentWorks } from "./HowEquipmentWorks";
import { itemColumns } from "./itemColumns";
import { ItemFilters } from "./ItemFilters";
import { ItemInspector } from "./ItemInspector";
import { findItems, groupsOfItems, itemsFor, itemsInPageOrder, noItemFilters, sharedBy, usualStart, type ItemGroup, type KnownItem } from "./itemList";
import { itemTypes } from "./itemWords";
import { NotListed } from "./NotListed";
import { plural } from "./words";

const nothingYet: EquipmentAnswer = { items: [], abilities: [], loot: [], rules: { wearing: [], selling: [] } };

interface EquipmentProps {
  answer: HeroesAnswer;
  /** False while the answer is on the way. */
  isThere: boolean;
  tabs: ListTab[];
}

/** Whom to give an item to, where to find it, and whether to sell it. */
export function Equipment({ answer: heroesAnswer, isThere, tabs }: EquipmentProps) {
  const { heroes, classes, attributes } = heroesAnswer;
  const { params, adjust } = useAddress();
  const answer = useAnswer<EquipmentAnswer>("/equipment");
  const onPhone = useMedia(phone);
  const { loot, rules } = answer ?? nothingYet;
  const { items, faction, result } = itemsFor(answer ?? nothingYet, heroesAnswer, params);
  const isReady = isThere && answer !== undefined;

  const panel = usePanel(isReady ? items : undefined, false);
  const { shown } = panel;
  const openKey = params.get("open");

  const question = params.get("q") ?? "";
  const isHidden = findItems(items, new URLSearchParams({ q: question }), { faction, attributes, loot }).found.length > 0;
  // A faction hides nothing, so it stays.
  const withoutFilters = () => adjust({ ...noItemFilters, q: question, faction: params.get("faction") });

  const shared = new Map(itemTypes.map((type) => [type, sharedBy(items, type)]));
  const sorting = sortingFrom(params.get("sort"));
  const columns = itemColumns({
    shown: result.found,
    attributes,
    faction,
    loot,
    shared,
    foundIn: result.foundIn,
    onPhone,
    onOpen: ({ key }) => panel.open(key),
  });
  const sort = (id: string) => {
    const down = sorting?.column === id ? !sorting.down : columns.find((column) => column.id === id)?.highestFirst;
    adjust({ sort: down ? `-${id}` : id });
  };
  const groups = groupsOfItems(sorted(itemsInPageOrder(result.found), columns, sorting), faction);
  // Pets are only a look, so they stay folded. Whoever searches or follows a link still finds them.
  const [areUnfolded, areWanted] = [params.has("pets"), params.has("q") || shown?.type === "pet"];

  return (
    <>
      <ItemFilters
        heroes={heroes}
        classes={classes}
        all={items.filter(({ type }) => type !== "pet").length}
        result={isReady ? result : undefined}
      />
      <HowItWorks sentence="Items cannot be bought, and a sold one is gone" title="How equipment works">
        {isReady && <HowEquipmentWorks rules={rules} />}
      </HowItWorks>
      <div className={`${page.workspace} ${panel.isOpen ? page.withPanel : ""}`}>
        <DataTable
          label="Equipment"
          hideTitles={onPhone}
          columns={columns}
          rows={result.found}
          groups={groups.map((group) => ({
            id: group.id,
            rows: group.type === "pet" && !areUnfolded && !areWanted ? [] : group.items,
            heading:
              group.type === "pet" ? (
                <PetsHeading {...group}>
                  {!areWanted && (
                    <button className="quiet" aria-expanded={areUnfolded} onClick={() => adjust({ pets: areUnfolded ? null : "shown" })}>
                      {areUnfolded ? "Hide them" : "Show them"}
                    </button>
                  )}
                </PetsHeading>
              ) : (
                <Heading {...group} start={usualStart(items, heroes, group.items[0])} shared={group.type && shared.get(group.type)} />
              ),
          }))}
          rowKey={(item) => item.ref.key}
          sorting={sorting}
          onSort={sort}
          openKey={shown?.ref.key}
          empty={isReady ? <NothingFound one="item" question={question} tabs={tabs} onWithoutFilters={isHidden ? withoutFilters : undefined} /> : "Loading equipment"}
        />
        {panel.isOpen && (
          <Inspector
            label="Item inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={panel.covering}
            openButton={panel.openButton}
            onBack={panel.onBack}
            onClose={panel.onClose}
          >
            {shown && (
              <ItemInspector
                item={shown}
                items={items}
                heroes={heroes}
                attributes={attributes}
                loot={loot}
                faction={faction}
                outsideFilters={!result.found.includes(shown)}
              />
            )}
            {panel.isGone && openKey && <WithoutRow key={openKey} thing={openKey} more={NotListed} />}
          </Inspector>
        )}
      </div>
    </>
  );
}

interface HeadingProps extends ItemGroup {
  start?: KnownItem;
  shared?: Ability[];
}

/** "One-handed weapons 19 · for Defenders only · most start with Short Sword". */
function Heading({ title, type, items, start, shared = [] }: HeadingProps) {
  const { addressWith } = useAddress();
  const { heroClass } = items[0];
  return (
    <>
      <strong className={styles.group}>{title}</strong> {items.length}
      {type && ` · for ${heroClass ? `${plural(heroClass)} only` : "every class"}`}
      {heroClass && type && start && (
        <>
          {" "}
          · most start with <Link to={addressWith({ open: start.ref.key })}>{start.ref.name}</Link>
        </>
      )}
      {shared.map(({ ref, effects }) => (
        <span key={ref.key}>
          {" "}
          · all with {ref.name}
          {effects.length > 0 && ": "}
          <LinesInRow effects={effects} />
        </span>
      ))}
    </>
  );
}

function PetsHeading({ title, items, children }: ItemGroup & { children: ReactNode }) {
  const areOnlyALook = items.every(
    ({ sale, does, bonus, sources }) =>
      !sale && does.length === 0 && Object.keys(bonus).length === 0 && sources.every(({ way }) => way === "profile"),
  );
  return (
    <>
      <strong className={styles.group}>{title}</strong> {items.length} {areOnlyALook && "·"}{" "}
      {areOnlyALook && "only a look, from your player profile; they cannot be sold"} {children}
    </>
  );
}
