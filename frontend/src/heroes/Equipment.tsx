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
import { GroupHeading } from "@/parts/GroupHeading";
import { HowItWorks } from "@/parts/HowItWorks";
import { Inspector } from "@/parts/Inspector";
import { sorted, sortingFrom } from "@/parts/sorted";
import page from "@/parts/TablePage.module.css";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanel } from "@/parts/usePanel";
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
          groups={groups.map((group) => {
            const isFolded = group.type === "pet" && !areUnfolded && !areWanted;
            // The items of other factions stand together whatever their type is.
            const sharedHere = (group.type && shared.get(group.type)) ?? [];
            const note =
              group.type === "pet"
                ? aboutPets(group.items)
                : group.type && <ForWhom {...group} start={usualStart(items, heroes, group.items[0])} />;
            return {
              id: group.id,
              rows: isFolded ? [] : group.items,
              heading: (
                <GroupHeading title={group.title} amount={group.items.length} note={onPhone ? undefined : note}>
                  {group.type === "pet" && !areWanted && (
                    <>
                      {" "}
                      <button className="quiet" aria-expanded={areUnfolded} onClick={() => adjust({ pets: areUnfolded ? null : "shown" })}>
                        {areUnfolded ? "Hide them" : "Show them"}
                      </button>
                    </>
                  )}
                </GroupHeading>
              ),
              // The heading stays in view, so it has one line only.
              under: ((onPhone && note) || sharedHere.length > 0) && (
                <>
                  {onPhone && note}
                  <AllWith abilities={sharedHere} />
                </>
              ),
            };
          })}
          rowKey={(item) => item.ref.key}
          sorting={sorting}
          onSort={sort}
          openKey={shown?.ref.key}
          empty={isReady ? <NothingFound one="item" question={question} tabs={tabs} onWithoutFilters={isHidden ? withoutFilters : undefined} /> : "Loading equipment"}
        />
        {panel.isOpen && (
          <Inspector
            kind="Item"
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

/** "for Defenders only · most start with Short Sword". */
function ForWhom({ items, start }: ItemGroup & { start?: KnownItem }) {
  const { addressWith } = useAddress();
  const { heroClass } = items[0];
  return (
    <>
      for {heroClass ? `${plural(heroClass)} only` : "every class"}
      {heroClass && start && (
        <>
          {" "}
          · most start with <Link to={addressWith({ open: start.ref.key })}>{start.ref.name}</Link>
        </>
      )}
    </>
  );
}

const AllWith = ({ abilities }: { abilities: Ability[] }) =>
  abilities.map(({ ref, effects, never }) => (
    <div key={ref.key}>
      All with {ref.name}
      {(effects.length > 0 || never) && ": "}
      <LinesInRow effects={effects} never={never} />
    </div>
  ));

function aboutPets(pets: KnownItem[]): string | undefined {
  const areOnlyALook = pets.every(
    ({ sale, does, bonus, sources }) =>
      !sale && does.length === 0 && Object.keys(bonus).length === 0 && sources.every(({ way }) => way === "profile"),
  );
  return areOnlyALook ? "only a look, from your player profile; they cannot be sold" : undefined;
}
