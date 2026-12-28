import type { ReactNode } from "react";
import type { Player } from "@/game/buildings/forPlayer";
import type { CitiesAnswer } from "@/game/cityTypes";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import type { Tab } from "@/parts/Tabs";
import type { Filters } from "./cityList";

/** What every list of the page gets. */
export interface CityListProps {
  /** Undefined while it is on the way. */
  answer?: CitiesAnswer;
  tabs: Tab[];
  factions: MajorFaction[];
  filters: Filters;
  player: Player;
  /** Undefined without a faction, and while there is no plan for it. */
  plan?: OpenPlan;
  openKey?: string;
  /** The details of the open row. */
  opened: ReactNode;
  onOpen: (thing: Named) => void;
  empty: ReactNode;
}
