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
import { findHeroes, kindsOfCouncilor, noFilters, partsOf, places, type KnownHero } from "./heroList";

const ways: Source["way"][] = ["market", "draw", "quest"];
/** Every Hero helps in battle, by its attributes. */
const namesOfPlaces = { council: "In the Council", haven: "In a Haven", battle: "Has a battle trait" };

interface HeroFiltersProps {
  answer: HeroesAnswer;
  heroes: KnownHero[];
  factions: Ref[];
  faction?: Ref;
  /** Undefined while the heroes are on the way. */
  result?: SearchResult<KnownHero>;
  tabs: ListTab[];
  /** The chosen faction, and how many of the found heroes are its own. */
  own?: { name: string; amount: number };
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** The page with its title and its filters. Every filter stands in the address and nowhere else. */
export function HeroFilters({ answer, heroes, factions, faction, result, tabs, own, whole, children }: HeroFiltersProps) {
  const { params, filterBy } = useAddress();
  const filter = (name: string, title: string, options: FilterOption[], more?: Partial<Filter>): Filter => {
    const count = (option: string) => {
      const wanted = new URLSearchParams(params);
      wanted.set(name, option);
      return findHeroes(heroes, wanted, faction).found.length;
    };
    return { name, title, options, count, ...more };
  };
  const named = (name: string) => ({ value: name, name });
  // It hides nobody, so its words say what it brings to the top.
  const ofChosen = own && `${own.amount} of the ${own.name}`;
  const filters = [
    filter("class", "Class", answer.classes.map(({ name }) => ({ ...named(name), icon: iconWith(heroClassIcon(name)) }))),
    filter("council", "Kind of Councilor", kindsOfCouncilor(answer).map(named)),
    filter("helps", "Helps with", yieldsToChoose.map(yieldOption)),
    filter("where", "Where it helps", places.map((place) => ({ value: place, name: namesOfPlaces[place] }))),
    filter("way", "How to get", ways.map((way) => ({ value: way, name: wayOf({ way }) }))),
    filter("faction", "Faction", factions.map((one) => ({ value: one.key, name: one.name, words: ofChosen, icon: <Emblem faction={one} /> })), {
      note: "Its own Heroes first, then who else can come to it",
      count: (option) => result?.found.filter((hero) => hero.faction?.key === option).length ?? 0,
    }),
  ];
  // Of all heroes: the filter is on, also when the search finds nobody who has it.
  const shared = heroes.flatMap(partsOf).find(({ key }) => key === params.get("with"))?.name;
  const q = params.get("q") ?? "";
  return (
    <Filtered
      title={result ? countOf(result.found.length, heroes.length, "heroes") : "Heroes"}
      tabs={{ label: "Views of the heroes", tabs }}
      filters={filters}
      others={[{ name: "q", words: q && `“${q}”` }, { name: "with", words: shared }]}
      search={
        <>
          <SearchBox
            label="Search heroes and what they do"
            example="Names and what they do: mary, fen"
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

export const iconWith = (src: string | undefined) => src && <Icon src={src} />;

function yieldOption(kind: (typeof yieldsToChoose)[number]): FilterOption {
  const name = nameOfYield(kind);
  const icon = textIcon(pictureOf(kind));
  return { value: kind, name, words: `Helps with ${name}`, icon: icon && <Icon {...icon} /> };
}
