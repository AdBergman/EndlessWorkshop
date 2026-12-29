import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import { erasToChoose } from "@/game/eras";
import { nameOfYield, pictureOf } from "@/game/helpsWith";
import { textIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { MajorFaction, YieldKind } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import { Filtered, type Filter, type FilterOption } from "@/parts/Filtered";
import { Icon } from "@/parts/Icon";
import type { Tab } from "@/parts/Tabs";
import { SearchBox } from "@/parts/Toolbar";
import type { Filters } from "./cityList";

/** What a City can be short of, and what it defends itself with. */
export const yieldsOfCities: YieldKind[] = ["food", "industry", "dust", "science", "influence", "approval", "fortification"];

/** In the address, where the others have the key of a faction and the number of an Era. */
export const ofMinorFactions = "minor";
export const withoutEra = "none";

export const tabsLabel = "What a City can build";

/** What this page keeps of its filters in the address. */
export const noFilters = { q: null, faction: null, era: null, helps: null, sort: null };

interface CityFiltersProps {
  /** One and many of what the list holds: "improvement", "improvements". */
  one: string;
  many: string;
  /** The parts of the page. */
  tabs: Tab[];
  factions: MajorFaction[];
  filters: Filters;
  /** Which filters the list knows. */
  has: ("helps" | "era" | "faction" | "minor")[];
  /** Typed into its search, for a hint. Undefined: a list that is read as a whole. */
  example?: string;
  /** What passes the filters. Undefined while the answer is on the way. */
  result?: SearchResult<unknown>;
  /** How much the list has without filters. */
  total: number;
  /** How much would pass others. */
  countWith: (filters: Filters) => number;
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** A list of the page with its title and its filters. Every filter stands in the address and nowhere else. */
export function CityFilters({ one, many, tabs, factions, filters, has, example, result, total, countWith, whole, children }: CityFiltersProps) {
  const { go, filterBy } = useAddress();
  const { q, faction, era, ofMinor, withoutEra: hasNoEra, helps } = filters;
  const knows = (name: (typeof has)[number]) => has.includes(name);
  const all: Filter[] = [
    {
      name: "helps",
      title: "What it gives",
      options: yieldsOfCities.filter((kind) => !faction?.noUseFor.includes(kind)).map(yieldOption),
      count: (kind) => countWith({ ...filters, helps: kind as YieldKind }),
    },
    {
      name: "era",
      title: "Era",
      note: "What can be had by then",
      options: eraOptions,
      count: (chosen) =>
        countWith({ ...filters, ...(chosen === withoutEra ? { era: undefined, withoutEra: true } : { era: Number(chosen), withoutEra: false }) }),
    },
    {
      name: "faction",
      title: "For whom",
      isInTitle: true,
      options: [
        ...factions.map(({ key, name }) => ({ value: key, name, icon: <Emblem faction={{ key }} /> })),
        ...(knows("minor") ? [{ value: ofMinorFactions, name: "Minor factions" }] : []),
      ],
      // How many the minor factions bring is known only once somebody asks for them.
      count: (key) => (key === ofMinorFactions ? undefined : countWith({ ...filters, ofMinor: undefined, faction: factions.find((some) => some.key === key) })),
    },
  ];
  const amount = result?.found.length;
  const whose = !knows("faction") ? "" : faction ? ` for the ${faction.name}` : ofMinor ? " of minor factions" : "";
  // With a faction and another filter one line has no room for the word, which the tabs beside it say too.
  const isShort = (faction ?? ofMinor) && (q || era || hasNoEra || helps);
  const what = !isShort ? ` ${amount === 1 ? one : many}` : whose ? "" : " found";
  const inside = [faction && `for the ${faction.name}`, era && `by Era ${era}`].filter(Boolean).join(" ");
  return (
    <Filtered
      title={amount === undefined ? capitalized(many) : `${amount === total ? "All " : ""}${amount}${what}${whose}`}
      tabs={{ label: tabsLabel, tabs }}
      filters={all.filter(({ name }) => knows(name as "helps"))}
      others={[
        { name: "q", words: q && `“${q}”` },
        // It hides nothing here, but what is counted is only for them.
        { name: "faction", words: !knows("faction") && faction && faction.name },
      ]}
      search={
        <>
          {example && (
            <SearchBox label={`Search ${many} and what they do`} example={`Names and what they do: ${example}`} value={q} onChange={(typed) => filterBy({ q: typed })} />
          )}
          <MyGameButton />
        </>
      }
      onReset={() => filterBy(noFilters)}
      whole={whole}
    >
      {result && <SearchNotes result={result} inside={inside} all={many} onShowMore={() => go({ faction: null, era: null })} />}
      {children}
    </Filtered>
  );
}

const yieldOption = (kind: YieldKind): FilterOption => {
  const icon = textIcon(pictureOf(kind));
  return { value: kind, name: nameOfYield(kind), icon: icon && <Icon {...icon} /> };
};

const eraOptions: FilterOption[] = [
  ...Array.from({ length: erasToChoose }, (_, index) => ({ value: `${index + 1}`, name: `By Era ${index + 1}` })),
  { value: withoutEra, name: "No fixed Era" },
];
