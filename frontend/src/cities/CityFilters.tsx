import { useAddress } from "@/app/useAddress";
import { erasToChoose } from "@/game/eras";
import { yieldsToChoose } from "@/game/helpsWith";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { Building } from "@/game/cityTypes";
import type { MajorFaction } from "@/game/types";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { eraOf, type Filters } from "./cityList";
import { HelpsWith } from "./HelpsWith";

interface CityFiltersProps {
  factions: MajorFaction[];
  filters: Filters;
  /** What is searched: "improvements". */
  all: string;
  /** How many of them there are. */
  amount: number;
  /** What passes the filters. Undefined while the buildings are on the way. */
  result?: SearchResult<Building>;
}

/** Every filter stands in the address and nowhere else. */
export function CityFilters({ factions, filters, all, amount, result }: CityFiltersProps) {
  const { q, faction, era, helps } = filters;
  const { adjust, go } = useAddress();
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label={`Search ${all} and what they do`}
            placeholder="Names and what they do: Extractor"
            value={q}
            onChange={(typed) => adjust({ q: typed })}
          />
        }
        choices={
          <>
            <Choice
              label="Faction"
              all="All factions"
              options={factions.map(({ key, name }) => ({ value: key, name }))}
              value={faction?.key ?? ""}
              onChange={(key) => adjust({ faction: key })}
            />
            <Choice
              label="Era"
              all="All Eras"
              options={Array.from({ length: erasToChoose }, (_, index) => ({
                value: `${index + 1}`,
                name: `By Era ${index + 1}`,
              }))}
              value={era ? `${era}` : ""}
              onChange={(chosen) => adjust({ era: chosen })}
            />
          </>
        }
        always={
          <HelpsWith
            kinds={yieldsToChoose.filter((kind) => !faction?.noUseFor.includes(kind))}
            chosen={helps}
            onChoose={(kind) => adjust({ helps: kind })}
          />
        }
        filters={[
          { name: "faction", words: faction?.name },
          { name: "era", words: era ? `By Era ${era}` : undefined },
        ]}
        onRemove={(name) => adjust({ [name]: null })}
        onReset={() => adjust({ q: null, faction: null, era: null, helps: null })}
        count={result && `${result.found.length} of ${amount} ${all}${withoutEraInWords(result.found, filters)}`}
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

function withoutEraInWords(found: Building[], { faction, era }: Filters): string {
  const withoutEra = era ? found.filter((building) => eraOf(building, faction) === undefined).length : 0;
  return withoutEra > 0 ? `, ${withoutEra} with no fixed Era` : "";
}
