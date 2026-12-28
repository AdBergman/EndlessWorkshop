import { useAddress } from "@/app/useAddress";
import { yieldsToChoose } from "@/game/helpsWith";
import { HelpsWithButtons } from "@/game/HelpsWithButtons";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { countOf } from "@/parts/countOf";
import { FilterLine } from "@/parts/FilterLine";
import { SearchBox } from "@/parts/Toolbar";
import type { Filters } from "./cityList";

interface ResourceFiltersProps {
  filters: Filters;
  /** How many resources there are. */
  amount: number;
  /** What a search found. Undefined while they are on the way. */
  result?: SearchResult<unknown>;
}

/** Nothing here comes with an Era. A faction chosen on another list only changes what is counted, so its chip says so. */
export function ResourceFilters({ filters: { q, faction, helps }, amount, result }: ResourceFiltersProps) {
  const { adjust } = useAddress();
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search resources and what they do"
            example="Names and what they do: Health"
            value={q}
            onChange={(typed) => adjust({ q: typed })}
          />
        }
        choices={null}
        always={
          <HelpsWithButtons
            kinds={yieldsToChoose.filter((kind) => !faction?.noUseFor.includes(kind))}
            chosen={helps}
            onChoose={(kind) => adjust({ helps: kind })}
          />
        }
        filters={[{ name: "faction", words: faction?.name, chipOnly: true }]}
        onRemove={(name) => adjust({ [name]: null })}
        onReset={() => adjust({ q: null, faction: null, era: null, helps: null })}
        count={result && countOf(result.found.length, amount, "resources")}
      >
        <MyGameButton />
      </FilterLine>
      {/* Nothing hides a resource but what it helps with, so nothing is found outside. */}
      {result && <SearchNotes result={result} inside="" all="resources" onShowMore={() => undefined} />}
    </>
  );
}
