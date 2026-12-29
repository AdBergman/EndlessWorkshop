import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import { erasToChoose } from "@/game/eras";
import { theFactions } from "@/game/forWhom";
import { nameOfYield, pictureOf } from "@/game/helpsWith";
import { textIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { MajorFaction, YieldKind } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import { Filtered, type Filter, type FilterOption } from "@/parts/Filtered";
import { Icon } from "@/parts/Icon";
import type { Tab, TabsProps } from "@/parts/Tabs";
import { SearchBox } from "@/parts/Toolbar";
import type { Filters } from "./cityList";

/** What a City can be short of, and what it defends itself with. */
export const yieldsOfCities: YieldKind[] = ["food", "industry", "dust", "science", "influence", "approval", "fortification"];

/** In the address, where the others have the key of a faction and the number of an Era. */
export const ofMinorFactions = "minor";
export const withoutEra = "none";

/** The parts of the page. */
export const tabsOf = (tabs: Tab[]): TabsProps => ({ label: "Parts of Cities", tabs, isMenuOnPhone: true });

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
  /** What has to be seen without opening the filters. */
  inLine?: ReactNode;
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** A list of the page with its title and its filters. Every filter stands in the address and nowhere else. */
export function CityFilters({ one, many, tabs, factions, filters, has, example, result, total, countWith, inLine, whole, children }: CityFiltersProps) {
  const { go, filterBy } = useAddress();
  const { q, faction, era } = filters;
  const knows = (name: (typeof has)[number]) => has.includes(name);
  const all: Filter[] = [
    {
      name: "helps",
      title: "Helps with",
      options: yieldsOfCities.filter((kind) => !faction?.noUseFor.includes(kind)).map(yieldOption),
      count: (kind) => countWith({ ...filters, helps: kind as YieldKind }),
    },
    {
      name: "era",
      title: "Era",
      note: "Available by then",
      options: eraOptions,
      count: (chosen) =>
        countWith({ ...filters, ...(chosen === withoutEra ? { era: undefined, withoutEra: true } : { era: Number(chosen), withoutEra: false }) }),
    },
    {
      name: "faction",
      title: "Faction",
      options: [
        ...factions.map((one) => ({ value: one.key, name: one.name, whose: `of ${theFactions([one])}`, icon: <Emblem faction={one} /> })),
        ...(knows("minor") ? [{ value: ofMinorFactions, name: "Minor factions", whose: "of the minor factions" }] : []),
      ],
      // How many the minor factions bring is known only once somebody asks for them.
      count: (key) => (key === ofMinorFactions ? undefined : countWith({ ...filters, ofMinor: undefined, faction: factions.find((some) => some.key === key) })),
    },
  ];
  const amount = result?.found.length;
  const inside = [faction && `for the ${faction.name}`, era && `by Era ${era}`].filter(Boolean).join(" ");
  return (
    <Filtered
      title={amount === undefined ? capitalized(many) : `${amount === total ? "All " : ""}${amount} ${amount === 1 ? one : many}`}
      tabs={tabsOf(tabs)}
      inLine={inLine}
      filters={all.filter(({ name }) => knows(name as "helps"))}
      others={[
        { name: "q", words: q && `“${q}”` },
        // It hides nothing here, but what is counted is only for them.
        ...(faction && !knows("faction")
          ? [{ name: "faction", words: faction.name, icon: <Emblem faction={faction} />, hidesNothing: true as const }]
          : []),
      ]}
      search={
        <>
          {example && (
            <SearchBox label={`Search ${many} and effects`} example={`Name or effect: ${example}`} value={q} onChange={(typed) => filterBy({ q: typed })} />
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
