import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import type { HeroesAnswer } from "@/game/heroTypes";
import { heroClassIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import type { ListTab } from "@/game/NothingFound";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { countOf } from "@/parts/countOf";
import { Filtered, type Filter, type FilterOption } from "@/parts/Filtered";
import { Icon } from "@/parts/Icon";
import { SearchBox } from "@/parts/Toolbar";
import { iconWith } from "./HeroFilters";
import { placeIcon } from "./heroIcons";
import { majorFactions } from "./heroList";
import { noItemFilters, type KnownItem } from "./itemList";
import { colorOf, itemTypes, rarities, rarityOf, severalOf } from "./itemWords";
import { counted, plural } from "./words";

interface ItemFiltersProps {
  answer: HeroesAnswer;
  items: KnownItem[];
  /** Undefined while the items are on the way. */
  result?: SearchResult<KnownItem>;
  /** What there would be with these filters. */
  findWith: (params: URLSearchParams) => KnownItem[];
  tabs: ListTab[];
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** The page with its title and its filters. Every filter stands in the address and nowhere else. */
export function ItemFilters({ answer: { heroes, classes }, items, result, findWith, tabs, whole, children }: ItemFiltersProps) {
  const { params, go, filterBy } = useAddress();
  const value = (name: string) => params.get(name) ?? "";
  const filter = (name: string, title: string, options: FilterOption[], more?: Partial<Filter>): Filter => {
    const count = (option: string) => {
      const wanted = new URLSearchParams(params);
      wanted.set(name, option);
      return findWith(wanted).length;
    };
    return { name, title, options, count, ...more };
  };
  const filters = [
    filter("type", "Type", itemTypes.map((type) => ({ value: type, name: severalOf(type), icon: <Icon src={placeIcon(type)} /> }))),
    filter(
      "class",
      "Class",
      classes.map(({ name }) => ({ value: name, name: plural(name), icon: iconWith(heroClassIcon(name)) })),
      { note: "Items of the class, and those for every class" },
    ),
    filter(
      "rarity",
      "Rarity",
      rarities.map((rarity) => ({ value: rarity, name: rarityOf({ rarity }), icon: <Icon src={gear} color={colorOf(rarity)} /> })),
    ),
    filter("faction", "Faction", majorFactions(heroes).map((one) => ({ value: one.key, name: one.name, words: `${one.name} first`, icon: <Emblem faction={one} /> })), {
      note: "Items only for other factions stand last",
      hidesNothing: true,
      count: undefined,
    }),
  ];
  const wordsOf = (name: string) => filters.find((one) => one.name === name)!.options.find((option) => option.value === value(name))?.name;
  // Of all items: the filter is on, also when the search finds nothing that has it.
  const ability = items.flatMap(({ abilities }) => abilities).find(({ key }) => key === value("with"))?.name;
  const [type, rarity, heroClass] = ["type", "rarity", "class"].map(wordsOf);
  const inside = [rarity?.toLowerCase(), type?.toLowerCase(), ability && `with ${ability}`, heroClass && `for ${heroClass}`]
    .filter(Boolean)
    .join(" ");
  const petsAmong = (some: KnownItem[]) => some.filter((item) => item.type === "pet").length;
  const pets = petsAmong(result?.found ?? []);
  const title =
    result && `${countOf(result.found.length - pets, items.length - petsAmong(items), "items")}${pets > 0 ? `, ${counted(pets, "pet")}` : ""}`;
  return (
    <Filtered
      title={title ?? "Equipment"}
      tabs={{ label: "Views of the heroes", tabs, isMenuOnPhone: true }}
      filters={filters}
      isWaiting={!result}
      others={[{ name: "q", words: value("q") && `“${value("q")}”` }, { name: "with", words: ability }]}
      search={
        <>
          <SearchBox
            label="Search equipment by name or effect"
            example="Name or effect: Shield"
            value={value("q")}
            onChange={(q) => filterBy({ q })}
          />
          <MyGameButton />
        </>
      }
      onReset={() => filterBy({ ...noItemFilters, sort: null })}
      whole={whole}
    >
      {result && (
        <SearchNotes
          result={result}
          inside={inside ? `among those ${inside}` : "with these filters"}
          all="equipment"
          onShowMore={() => go({ class: null, type: null, rarity: null, with: null })}
          onNarrow={({ key }) => filterBy({ with: key })}
        />
      )}
      {children}
    </Filtered>
  );
}

const gear = "/svg/common/UI_Common_HeroEquipment.svg";
