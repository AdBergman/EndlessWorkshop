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
import { itemTypes, rarities, rarityColors, rarityOf, severalOf } from "./itemWords";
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
  const { params, go, adjust } = useAddress();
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
    filter("type", "Kind", itemTypes.map((type) => ({ value: type, name: severalOf(type), icon: <Icon src={placeIcon(type)} /> }))),
    filter(
      "class",
      "Class",
      classes.map(({ name }) => ({ value: name, name: plural(name), icon: iconWith(heroClassIcon(name)) })),
      { note: "Its own, and what every class can wear" },
    ),
    filter(
      "rarity",
      "Rarity",
      rarities.map((rarity) => ({ value: rarity, name: rarityOf({ rarity }), icon: <Icon src={gear} color={rarityColors[rarity]} /> })),
    ),
    filter("faction", "Faction", majorFactions(heroes).map((one) => ({ value: one.key, name: one.name, icon: <Emblem faction={one} /> })), {
      note: "What only others can get stands last",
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
      tabs={{ label: "Views of the heroes", tabs }}
      filters={filters}
      others={[{ name: "q", words: value("q") && `“${value("q")}”` }, { name: "with", words: ability }]}
      search={
        <>
          <SearchBox
            label="Search equipment and what it does"
            example="Names and what they do: Shield"
            value={value("q")}
            onChange={(q) => adjust({ q })}
          />
          <MyGameButton />
        </>
      }
      onReset={() => adjust({ ...noItemFilters, sort: null })}
      whole={whole}
    >
      {result && (
        <SearchNotes
          result={result}
          inside={inside ? `among those ${inside}` : "with these filters"}
          all="equipment"
          onShowMore={() => go({ class: null, type: null, rarity: null, with: null })}
          onNarrow={({ key }) => adjust({ with: key })}
        />
      )}
      {children}
    </Filtered>
  );
}

const gear = "/svg/common/UI_Common_HeroEquipment.svg";
