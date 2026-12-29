import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import { nameOfYield, pictureOf, yieldsToChoose } from "@/game/helpsWith";
import type { HeroesAnswer } from "@/game/heroTypes";
import { heroClassIcon, textIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import type { ListTab } from "@/game/NothingFound";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { wayOf } from "@/game/sources";
import type { Ref, Source } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { Filtered, type Filter, type FilterOption } from "@/parts/Filtered";
import { Icon } from "@/parts/Icon";
import { SearchBox } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { findHeroes, kindsOfCouncilor, noFilters, partsOf, places, type KnownHero } from "./heroList";

const ways: Source["way"][] = ["market", "draw", "quest"];
/** Every Hero helps in battle, by its attributes. */
const namesOfPlaces = { council: "Council", haven: "Haven", battle: "Battle trait" };

interface HeroFiltersProps {
  answer: HeroesAnswer;
  heroes: KnownHero[];
  factions: Ref[];
  faction?: Ref;
  /** Undefined while the heroes are on the way. */
  result?: SearchResult<KnownHero>;
  tabs: ListTab[];
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** The page with its title and its filters. Every filter stands in the address and nowhere else. */
export function HeroFilters({ answer, heroes, factions, faction, result, tabs, whole, children }: HeroFiltersProps) {
  const { params, filterBy } = useAddress();
  const onPhone = useMedia(phone);
  const filter = (name: string, title: string, options: FilterOption[], more?: Partial<Filter>): Filter => {
    const count = (option: string) => {
      const wanted = new URLSearchParams(params);
      wanted.set(name, option);
      return findHeroes(heroes, wanted, faction).found.length;
    };
    return { name, title, options, count, ...more };
  };
  const named = (name: string) => ({ value: name, name });
  const filters = [
    filter("class", "Class", answer.classes.map(({ name }) => ({ ...named(name), icon: iconWith(heroClassIcon(name)) }))),
    filter("council", "Councilor", kindsOfCouncilor(answer).map(named)),
    filter("helps", "Yield", yieldsToChoose.map(yieldOption), { note: "On Districts, Cities or Units: for each one" }),
    filter("where", "Place", places.map((place) => ({ value: place, name: namesOfPlaces[place] }))),
    filter("way", "Source", ways.map((way) => ({ value: way, name: wayOf({ way }) }))),
    filter("faction", "Faction", factions.map((one) => ({ value: one.key, name: one.name, words: `${one.name} first`, icon: <Emblem faction={one} /> })), {
      hidesNothing: true,
      note: "Own Heroes first, then the others available",
      count: (option) => result?.found.filter((hero) => hero.faction?.key === option).length,
    }),
    ...(onPhone ? [order(answer)] : []),
  ];
  // Of all heroes: the filter is on, also when the search finds nobody who has it.
  const shared = heroes.flatMap(partsOf).find(({ key }) => key === params.get("with"))?.name;
  const q = params.get("q") ?? "";
  return (
    <Filtered
      title={result ? countOf(result.found.length, heroes.length, "heroes") : "Heroes"}
      tabs={{ label: "Views of the heroes", tabs, isMenuOnPhone: true }}
      filters={filters}
      isWaiting={!result}
      others={[{ name: "q", words: q && `“${q}”` }, { name: "with", words: shared }]}
      search={
        <>
          <SearchBox
            label="Search heroes by name or effect"
            example="Name or effect: Science"
            value={q}
            onChange={(q) => filterBy({ q })}
          />
          <MyGameButton />
        </>
      }
      onReset={() => filterBy({ ...noFilters, sort: null })}
      whole={whole}
    >
      {/* A faction hides nobody, so nothing is found outside. */}
      {result && (
        <SearchNotes result={result} inside="" all="heroes" onShowMore={() => undefined} onNarrow={({ key }) => filterBy({ with: key })} />
      )}
      {children}
    </Filtered>
  );
}

/** There the head of the table does not name the attributes, so nobody could sort by them. */
const order = ({ attributes }: HeroesAnswer): Filter => ({
  name: "sort",
  title: "Order",
  note: "Highest first",
  hidesNothing: true,
  options: attributes.map(({ number, ref: { name } }) => ({ value: `-${number}`, name, words: `Highest ${name}` })),
});

export const iconWith = (src: string | undefined) => src && <Icon src={src} />;

function yieldOption(kind: (typeof yieldsToChoose)[number]): FilterOption {
  const name = nameOfYield(kind);
  const icon = textIcon(pictureOf(kind));
  return { value: kind, name, words: `Helps with ${name}`, icon: icon && <Icon {...icon} /> };
}
