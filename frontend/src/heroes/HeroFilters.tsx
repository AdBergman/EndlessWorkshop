import { useAddress } from "@/app/useAddress";
import type { HeroesAnswer } from "@/game/heroTypes";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { wayOf } from "@/game/sources";
import type { Ref, Source } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { kindsOfCouncilor, noFilters, partsOf, type KnownHero } from "./heroList";
import styles from "./HeroFilters.module.css";

const ways: Source["way"][] = ["market", "draw", "quest"];

interface HeroFiltersProps {
  answer: HeroesAnswer;
  factions: Ref[];
  /** Undefined while the heroes are on the way. */
  result?: SearchResult<KnownHero>;
  /** The chosen faction, and how many of the found heroes are its own. */
  own?: { name: string; amount: number };
}

/** Every filter stands in the address and nowhere else. */
export function HeroFilters({ answer, factions, result, own }: HeroFiltersProps) {
  const { params, adjust } = useAddress();
  const value = (name: string) => params.get(name) ?? "";
  const named = (name: string) => ({ value: name, name });
  const filters = [
    { name: "faction", label: "Faction", all: "All factions", options: factions.map(({ key, name }) => ({ value: key, name })) },
    { name: "class", label: "Class", all: "All classes", options: answer.classes.map(({ name }) => named(name)) },
    { name: "council", label: "Kind of Councilor", all: "Every kind of Councilor", options: kindsOfCouncilor(answer).map(named) },
    { name: "way", label: "Way to get them", all: "Any way to get them", options: ways.map((way) => ({ value: way, name: wayOf({ way }) })) },
  ];
  const chosen = filters.map(({ name, options }) => ({ name, words: options.find((option) => option.value === value(name))?.name }));
  // Of all heroes: the filter is on, also when the search finds nobody who has it.
  const shared = answer.heroes.flatMap(partsOf).find(({ key }) => key === value("with"))?.name;
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search heroes and what they do"
            example="Names and what they do: mary, fen"
            value={value("q")}
            onChange={(q) => adjust({ q })}
          />
        }
        choices={
          <div className={styles.choices}>
            {filters.map(({ name, ...filter }) => (
              <Choice key={name} {...filter} value={value(name)} onChange={(key) => adjust({ [name]: key })} />
            ))}
          </div>
        }
        filters={[...chosen, { name: "with", words: shared, chipOnly: true }]}
        onRemove={(name) => adjust({ [name]: null })}
        onReset={() => adjust({ ...noFilters, sort: null })}
        count={result && `${countOf(result.found.length, answer.heroes.length, "heroes")}${own ? `, ${own.amount} of the ${own.name}` : ""}`}
      >
        <MyGameButton />
      </FilterLine>
      {/* A faction hides nobody, so nothing is found outside. */}
      {result && (
        <SearchNotes result={result} inside="" all="heroes" onShowMore={() => undefined} onNarrow={({ key }) => adjust({ with: key })} />
      )}
    </>
  );
}
