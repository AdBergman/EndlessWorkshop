import { useAddress } from "@/app/useAddress";
import { yieldsToChoose } from "@/game/helpsWith";
import { HelpsWithButtons } from "@/game/HelpsWithButtons";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { MajorFaction } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { FilterLine } from "@/parts/FilterLine";
import { SearchBox } from "@/parts/Toolbar";
import { eraOf, factionAndEraInWords, type Dated, type Filters } from "./cityList";
import { FactionAndEra } from "./FactionAndEra";

interface CityFiltersProps {
  factions: MajorFaction[];
  filters: Filters;
  /** What is searched: "improvements". */
  all: string;
  /** How many of them there are. */
  amount: number;
  /** What a search found. Undefined while the buildings are on the way. */
  result?: SearchResult<unknown>;
  /** The buildings that pass the filters. */
  found: Dated[];
}

/** Every filter stands in the address and nowhere else. */
export function CityFilters({ factions, filters, all, amount, result, found }: CityFiltersProps) {
  const { q, faction, era, helps } = filters;
  const { adjust, go } = useAddress();
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label={`Search ${all} and what they do`}
            example="Names and what they do: Extractor"
            value={q}
            onChange={(typed) => adjust({ q: typed })}
          />
        }
        choices={<FactionAndEra factions={factions} filters={filters} />}
        always={
          <HelpsWithButtons
            kinds={yieldsToChoose.filter((kind) => !faction?.noUseFor.includes(kind))}
            chosen={helps}
            onChoose={(kind) => adjust({ helps: kind })}
          />
        }
        filters={factionAndEraInWords(filters)}
        onRemove={(name) => adjust({ [name]: null })}
        onReset={() => adjust({ q: null, faction: null, era: null, helps: null })}
        count={result && countOf(found.length, amount, all) + withoutEraInWords(found, filters)}
      >
        <MyGameButton />
      </FilterLine>
      {result && (
        <SearchNotes
          result={result}
          inside={[faction && `for the ${faction.name}`, era && `by Era ${era}`].filter(Boolean).join(" ")}
          all={all}
          onShowMore={() => go({ faction: null, era: null })}
        />
      )}
    </>
  );
}

function withoutEraInWords(found: Dated[], { faction, era }: Filters): string {
  const withoutEra = era ? found.filter((one) => eraOf(one, faction) === undefined).length : 0;
  return withoutEra > 0 ? `, ${withoutEra} with no fixed Era` : "";
}
