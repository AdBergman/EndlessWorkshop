import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { MyGameButton } from "@/game/MyGameButton";
import type { MajorFaction } from "@/game/types";
import { FilterLine } from "@/parts/FilterLine";
import { factionAndEraInWords, type Filters } from "./cityList";
import { FactionAndEra } from "./FactionAndEra";
import styles from "./NeighbourGrid.module.css";

interface NeighbourFiltersProps {
  factions: MajorFaction[];
  filters: Filters;
  /** What was found, in words. */
  count?: string;
  /** What is chosen all the time, in the place where other lists have their search. */
  children?: ReactNode;
}

/** The grid is read as a whole, so there is no search in it. */
export function NeighbourFilters({ factions, filters, count, children }: NeighbourFiltersProps) {
  const { adjust } = useAddress();
  return (
    <FilterLine
      search={children && <div className={styles.first}>{children}</div>}
      choices={<FactionAndEra factions={factions} filters={filters} />}
      filters={factionAndEraInWords(filters)}
      onRemove={(name) => adjust({ [name]: null })}
      onReset={() => adjust({ faction: null, era: null })}
      count={count}
    >
      <MyGameButton />
    </FilterLine>
  );
}
