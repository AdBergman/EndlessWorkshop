import { useAddress } from "@/app/useAddress";
import type { Hero, HeroClass } from "@/game/heroTypes";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { majorFactions } from "./heroList";
import { noItemFilters, type KnownItem } from "./itemList";
import { rarities, rarityOf } from "./itemWords";
import { counted, plural } from "./words";

interface ItemFiltersProps {
  heroes: Hero[];
  classes: HeroClass[];
  /** How many items there are, without the pets. */
  all: number;
  /** Undefined while the items are on the way. */
  result?: SearchResult<KnownItem>;
}

/** Every filter stands in the address and nowhere else. */
export function ItemFilters({ heroes, classes, all, result }: ItemFiltersProps) {
  const { params, go, adjust } = useAddress();
  const onPhone = useMedia(phone);
  const value = (name: string) => params.get(name) ?? "";
  const filters = [
    { name: "faction", label: "Faction", all: "All factions", options: majorFactions(heroes).map(({ key, name }) => ({ value: key, name })) },
    { name: "class", label: "Class", all: "All classes", options: classes.map(({ name }) => ({ value: name, name: plural(name) })) },
    { name: "rarity", label: "Rarity", all: "Every rarity", options: rarities.map((rarity) => ({ value: rarity, name: rarityOf({ rarity }) })) },
  ];
  const wordsOf = ({ name, options }: (typeof filters)[number]) => options.find((option) => option.value === value(name))?.name;
  const [, heroClass, rarity] = filters.map(wordsOf);
  const ability = result?.found.flatMap(({ abilities }) => abilities).find(({ key }) => key === value("with"))?.name;
  const pets = result?.found.filter(({ type }) => type === "pet").length ?? 0;
  const found = (result?.found.length ?? 0) - pets;
  const inside = [rarity?.toLowerCase(), ability && `with ${ability}`, heroClass && `for ${heroClass}`].filter(Boolean).join(" ");
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search equipment and what it does"
            placeholder={onPhone ? "Name or effect" : "Names and what they do: Shield"}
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
        count={result && [found < all ? `${found} of ${counted(all, "item")}` : counted(all, "item"), value("q") && pets > 0 && counted(pets, "pet")].filter(Boolean).join(", ")}
      >
        <MyGameButton />
      </FilterLine>
      {result && (
        <SearchNotes
          result={result}
          inside={`among those ${inside}`}
          all="equipment"
          onShowMore={() => go({ class: null, rarity: null, with: null })}
          onNarrow={({ key }) => adjust({ with: key })}
        />
      )}
    </>
  );
}
