import { useAddress } from "@/app/useAddress";
import type { Hero, HeroClass } from "@/game/heroTypes";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { countOf } from "@/parts/countOf";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { majorFactions } from "./heroList";
import { noItemFilters, type KnownItem } from "./itemList";
import { rarities, rarityOf } from "./itemWords";
import { counted, plural } from "./words";

interface ItemFiltersProps {
  heroes: Hero[];
  classes: HeroClass[];
  items: KnownItem[];
  /** Undefined while the items are on the way. */
  result?: SearchResult<KnownItem>;
}

/** Every filter stands in the address and nowhere else. */
export function ItemFilters({ heroes, classes, items, result }: ItemFiltersProps) {
  const { params, go, adjust } = useAddress();
  const value = (name: string) => params.get(name) ?? "";
  const filters = [
    { name: "faction", label: "Faction", all: "All factions", options: majorFactions(heroes).map(({ key, name }) => ({ value: key, name })) },
    { name: "class", label: "Class", all: "All classes", options: classes.map(({ name }) => ({ value: name, name: plural(name) })) },
    { name: "rarity", label: "Rarity", all: "Every rarity", options: rarities.map((rarity) => ({ value: rarity, name: rarityOf({ rarity }) })) },
  ];
  const wordsOf = ({ name, options }: (typeof filters)[number]) => options.find((option) => option.value === value(name))?.name;
  const [, heroClass, rarity] = filters.map(wordsOf);
  // Of all items: the filter is on, also when the search finds nothing that has it.
  const ability = items.flatMap(({ abilities }) => abilities).find(({ key }) => key === value("with"))?.name;
  const petsAmong = (some: KnownItem[]) => some.filter(({ type }) => type === "pet").length;
  const pets = petsAmong(result?.found ?? []);
  const inside = [rarity?.toLowerCase(), ability && `with ${ability}`, heroClass && `for ${heroClass}`].filter(Boolean).join(" ");
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search equipment and what it does"
            example="Names and what they do: Shield"
            value={value("q")}
            onChange={(q) => adjust({ q })}
          />
        }
        choices={filters.map(({ name, ...filter }) => (
          <Choice key={name} {...filter} value={value(name)} onChange={(key) => adjust({ [name]: key })} />
        ))}
        filters={[...filters.map((filter) => ({ name: filter.name, words: wordsOf(filter) })), { name: "with", words: ability, chipOnly: true }]}
        onRemove={(name) => adjust({ [name]: null })}
        onReset={() => adjust({ ...noItemFilters, sort: null })}
        count={result && `${countOf(result.found.length - pets, items.length - petsAmong(items), "items")}${value("q") && pets > 0 ? `, ${counted(pets, "pet")}` : ""}`}
      >
        <MyGameButton />
      </FilterLine>
      {result && (
        <SearchNotes
          result={result}
          inside={inside ? `among those ${inside}` : "with these filters"}
          all="equipment"
          onShowMore={() => go({ class: null, rarity: null, with: null })}
          onNarrow={({ key }) => adjust({ with: key })}
        />
      )}
    </>
  );
}
