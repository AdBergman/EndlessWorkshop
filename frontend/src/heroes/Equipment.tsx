import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Amounts } from "@/game/AboutAmounts";
import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { Hero, HeroesAnswer } from "@/game/heroTypes";
import { LinesInRow } from "@/game/LinesInRow";
import { useAnswer } from "@/game/load";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import type { Ability } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Explained, Notes } from "@/parts/HowItWorks";
import { Opened } from "@/parts/Opened";
import { sorted, sortingFrom } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { useLater } from "@/parts/useLater";
import { phone, useMedia } from "@/parts/useMedia";
import { useOpened } from "@/parts/useOpened";
import { HowEquipmentWorks } from "./HowEquipmentWorks";
import { itemColumns } from "./itemColumns";
import { ItemFilters } from "./ItemFilters";
import { findItems, groupsOfItems, itemsFor, itemsInPageOrder, noItemFilters, sharedBy, usualStart } from "./itemList";
import type { ItemGroup, KnownItem } from "./itemList";
import { itemTypes } from "./itemWords";
import { NotListed } from "./NotListed";
import { PanelLinks } from "./PanelLinks";
import { itemRows } from "./taken";
import { plural } from "./words";

const nothingYet: EquipmentAnswer = { items: [], abilities: [], loot: [], rules: { wearing: [], selling: [] } };

// What an open row says: most readers look at the list first.
const loadDetails = () => import("./ItemDetails");

interface EquipmentProps {
  answer: HeroesAnswer;
  /** False while the answer is on the way. */
  isThere: boolean;
  tabs: ListTab[];
}

/** Whom to give an item to, where to find it, and whether to sell it. */
export function Equipment({ answer: heroesAnswer, isThere, tabs }: EquipmentProps) {
  const { heroes, attributes } = heroesAnswer;
  const { params, adjust, filterBy } = useAddress();
  const answer = useAnswer<EquipmentAnswer>("/equipment");
  const onPhone = useMedia(phone);
  const { loot, rules, items: raw } = answer ?? nothingYet;
  const { items, faction, result } = itemsFor(answer ?? nothingYet, heroesAnswer, params);
  const findWith = (wanted: URLSearchParams) => findItems(items, wanted, { faction, attributes, loot }).found;
  const isReady = isThere && answer !== undefined;

  const opened = useOpened(isReady ? items : undefined);
  const { shown, gone } = opened;
  const Details = useLater(loadDetails, isReady)?.ItemDetails;

  const question = params.get("q") ?? "";
  const isHidden = findWith(new URLSearchParams({ q: question })).length > 0;
  // A faction hides nothing, so it stays.
  const withoutFilters = () => filterBy({ ...noItemFilters, q: question, faction: params.get("faction") });

  // Pets are only a look, so they stay folded. Whoever asks for them or follows a link still finds them.
  const [areUnfolded, areWanted] = [params.has("pets"), params.has("q") || params.get("type") === "pet" || shown?.type === "pet"];
  const isFolded = ({ type }: { type?: string }) => type === "pet" && !areUnfolded && !areWanted;

  const shared = new Map(itemTypes.map((type) => [type, sharedBy(items, type)]));
  const sorting = sortingFrom(params.get("sort"));
  const groupsOf = (some: KnownItem[]) => groupsOfItems(some, faction);
  const ofOthers = groupsOf(result.found).find(({ type }) => !type)?.items ?? [];
  const saidOf = (item: KnownItem) => (sorting || ofOthers.includes(item) ? undefined : shared.get(item.type));
  const columns = itemColumns({
    shown: result.found,
    attributes,
    faction,
    loot,
    saidOf,
    foundIn: result.foundIn,
    onPhone,
    onByType: sorting && (() => adjust({ sort: null })),
    onOpen: ({ key }) => opened.open(key),
  });
  const inOrder = sorted(itemsInPageOrder(result.found), columns, sorting);
  const groups = groupsOf(inOrder);
  // Who sorts all of them looks for the best of all, not of each type.
  const rows = (sorting ? inOrder : groups.flatMap(({ items }) => items)).filter((item) => !isFolded(item));

  const petsButton = !areWanted && (
    <>
      {" "}
      <button className="quiet" aria-expanded={areUnfolded} onClick={() => adjust({ pets: areUnfolded ? null : "shown" })}>
        {areUnfolded ? "Hide them" : "Show them"}
      </button>
    </>
  );
  const rowGroup = (group: ItemGroup): RowGroup<KnownItem> => {
    const { type } = group;
    // The items of other factions stand together whatever their type is.
    const sharedHere = (type && shared.get(type)) ?? [];
    const note = type === "pet" ? aboutPets(group.items) : type && <ForWhom {...group} items={items} heroes={heroes} />;
    return {
      id: group.id,
      rows: isFolded(group) ? [] : group.items,
      heading: (
        <GroupHeading title={group.title} amount={group.items.length} note={onPhone ? undefined : note}>
          {type === "pet" && petsButton}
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
  };

  const nothing = <NothingFound one="item" question={question} tabs={tabs} onWithoutFilters={isHidden ? withoutFilters : undefined} />;
  return (
    <ItemFilters
      answer={heroesAnswer}
      items={items}
      result={isReady ? result : undefined}
      findWith={findWith}
      tabs={tabs}
      whole={<TakeAlong name="equipment" table="Equipment" rows={() => itemRows(rows, attributes, loot, faction)} />}
    >
      <DataTable
        label="Equipment"
        hideTitles={onPhone}
        columns={columns}
        rows={sorting ? rows : result.found}
        groups={sorting ? undefined : groups.map(rowGroup)}
        rowKey={(item) => item.ref.key}
        hasKeys
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={shown?.ref.key}
        opened={
          Details && (
            <Opened kind="Item" opened={opened} inPlaces={3}>
              <PanelLinks>
                {shown && (
                  <Details
                    item={shown}
                    raw={raw.find(({ ref }) => ref.key === shown.ref.key) ?? shown}
                    items={items}
                    heroes={heroes}
                    attributes={attributes}
                    loot={loot}
                    faction={faction}
                    inHeading={saidOf(shown)}
                    outsideFilters={!result.found.includes(shown)}
                  />
                )}
                {gone && <WithoutRow key={gone} thing={gone} more={NotListed} />}
              </PanelLinks>
            </Opened>
          )
        }
        empty={isReady ? nothing : "Loading equipment"}
      />
      {rows.length > 0 && (
        <Notes>
          <p>You cannot buy an item, and one that you sell is gone. The Dust is what you get before the bonuses of your empire.</p>
        </Notes>
      )}
      {isReady && (
        <Explained id="equipment" title="How equipment works">
          <HowEquipmentWorks rules={rules} />
          <Amounts things={items.flatMap(({ does }) => does)} />
        </Explained>
      )}
    </ItemFilters>
  );
}

/** "for Defenders only, most start with Short Sword". */
function ForWhom({ type, items, heroes }: ItemGroup & { heroes: Hero[] }) {
  const { addressWith } = useAddress();
  const first = items.find((item) => item.type === type)!;
  const start = usualStart(items, heroes, first);
  return (
    <>
      for {first.heroClass ? `${plural(first.heroClass)} only` : "every class"}
      {first.heroClass && start && (
        <>
          , most start with <Link to={addressWith({ open: start.ref.key })}>{start.ref.name}</Link>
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
  return areOnlyALook ? "only a look from your player profile, and they cannot be sold" : undefined;
}
