import { useAddress } from "@/app/useAddress";
import { yieldsToChoose } from "@/game/helpsWith";
import { HelpsWithButtons } from "@/game/HelpsWithButtons";
import { MyGameButton } from "@/game/MyGameButton";
import { FilterLine } from "@/parts/FilterLine";
import { SearchBox } from "@/parts/Toolbar";
import type { Filters } from "./cityList";

interface ResourceFiltersProps {
  filters: Filters;
  /** What was found, in words. */
  count?: string;
}

/** Nothing here comes with an Era. A faction chosen on another list only changes what is counted, so its chip says so. */
export function ResourceFilters({ filters: { q, faction, helps }, count }: ResourceFiltersProps) {
  const { adjust } = useAddress();
  return (
    <FilterLine
      search={
        <SearchBox
          label="Search resources and what they do"
          placeholder="Names and what they do: Health"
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
      count={count}
    >
      <MyGameButton />
    </FilterLine>
  );
}
