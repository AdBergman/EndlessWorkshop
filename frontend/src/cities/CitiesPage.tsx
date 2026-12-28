import { lazy, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { playerOf, type Player } from "@/game/buildings/forPlayer";
import type { Building, CitiesAnswer, Resource } from "@/game/cityTypes";
import { readEra } from "@/game/eras";
import type { FactionsAnswer } from "@/game/factionTypes";
import { nameOfYield } from "@/game/helpsWith";
import { useAnswer, useExtra, useExtraOrFailure } from "@/game/load";
import type { Named } from "@/game/named";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import { DoneLine } from "@/game/plan/DoneLine";
import { planOf, readPlans } from "@/game/plan/keptPlans";
import { usePlans } from "@/game/plan/usePlans";
import type { SearchResult } from "@/game/sentences";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import type { InfoAnswer } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import { Opened } from "@/parts/Opened";
import { thenToCount } from "@/parts/thenToCount";
import { TitleLine } from "@/parts/TitleLine";
import { Choice } from "@/parts/Toolbar";
import { useKept } from "@/parts/useKept";
import { useOpened } from "@/parts/useOpened";
import { ofMinorFactions, tabsLabel, withoutEra, yieldsOfCities } from "./CityFilters";
import { findDistricts, findImprovements, type Filters } from "./cityList";
import { DistrictDetails } from "./DistrictDetails";
import { Districts } from "./Districts";
import { ImprovementDetails } from "./ImprovementDetails";
import { Improvements } from "./Improvements";
import type { CityListProps } from "./lists";
import { ResourceDetails } from "./ResourceDetails";
import { findResources } from "./resourceList";
import { Resources } from "./Resources";
import styles from "./details.module.css";

export default function CitiesPage() {
  return (
    <main className="page">
      <Answer of="cities" title="Cities">
        <Cities />
      </Answer>
    </main>
  );
}

// Loaded when somebody opens them: most come for a list.
const Neighbours = lazy(async () => ({ default: (await import("./Neighbours")).Neighbours }));
const HowApprovalWorks = lazy(async () => ({ default: (await import("./HowApprovalWorks")).HowApprovalWorks }));

const noTechnologies: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };

/** The parts beside the first list, as they stand in the address. */
const views = ["districts", "resources", "neighbours", "approval"] as const;

function Cities() {
  const cities = useAnswer<CitiesAnswer>("/cities");
  const info = useAnswer<InfoAnswer>("/info");
  const { params, adjust, addressWith } = useAddress();
  const view = views.find((one) => one === params.get("view"));
  const isOfMinor = !view && params.get("faction") === ofMinorFactions;
  const minor = useExtraOrFailure<FactionsAnswer>(isOfMinor ? "/factions" : undefined);
  // Without the faction of the address the list would be another one for a moment.
  const answer = info && (!isOfMinor || minor.answer) ? cities : undefined;
  const factions = info?.majorFactions ?? [];
  const { improvements = [], districts = [], resources = [] } = answer ?? {};

  const faction = factions.find((one) => one.key === params.get("faction"));
  // It is read as a whole, for what a player can build.
  const isList = view !== "neighbours";
  const filters: Filters = {
    q: (isList && params.get("q")) || "",
    faction,
    era: readEra(params.get("era")),
    withoutEra: params.get("era") === withoutEra,
    ofMinor: isOfMinor ? new Set(minor.answer?.minor.flatMap(({ buildings }) => buildings.map(({ ref }) => ref.key))) : undefined,
    helps: yieldsOfCities.find((kind) => isList && kind === params.get("helps") && !faction?.noUseFor.includes(kind)),
  };
  const player = playerOf(faction, districts);
  const foundImprovements = findImprovements(improvements, filters, player);
  const foundDistricts = findDistricts(districts, filters, player);
  const foundResources = findResources(resources, filters);

  const opened = useOpened<Building | Resource>(answer && [...improvements, ...districts.map(({ building }) => building), ...resources]);
  const { shown, gone } = opened;
  const openKey = params.get("open");
  const shownImprovement = improvements.find((improvement) => improvement === shown);
  const shownDistrict = districts.find((district) => district.building === shown);
  const shownResource = resources.find((resource) => resource === shown);
  const open = (thing: Named) => opened.open(thing.key);
  // What single factions have in its place shares the row of the common one.
  const rowKey = foundImprovements.found.find(({ versions }) => versions.some((version) => version === shown))?.building.ref.key ?? shown?.ref.key;

  // Only the technologies say what one costs at its place, so without them there is no plan here. They are many: they come for a list that
  // marks what is in a plan, or for a building that can go into one, and then they stay.
  const [keptPlans] = useKept("plans", readPlans);
  const [isPlanning, setPlanning] = useState(false);
  const isPlanShown = shownImprovement || shownDistrict || ((!view || view === "districts") && faction && planOf(keptPlans, faction));
  if (isPlanShown && !isPlanning) setPlanning(true);
  const technologies = useExtra<TechnologiesAnswer>(faction && isPlanning ? "/technologies" : undefined);
  const plans = usePlans(technologies ?? noTechnologies, faction);
  const plan = technologies && plans.open;

  // A link names only the thing, so the list is found by it. An Extractor stands with what it digs up.
  const dug = resources.find(({ extractor }) => extractor && extractor.ref.key === openKey);
  if (dug) return <Navigate to={addressWith({ view: "resources", open: dug.ref.key })} replace />;
  const home = shownDistrict ? "districts" : shownResource && "resources";
  if (home && !view && !filters.helps) return <Navigate to={addressWith({ view: home })} replace />;

  const tabFor = (name: string, one: string, many: string, id: (typeof views)[number] | undefined, result?: SearchResult<unknown>): ListTab => ({
    name,
    one,
    many,
    // Only the first list has something of the minor factions.
    address: addressWith({ view: id, open: null, sort: null, ...(isOfMinor && id && { faction: null }) }),
    current: view === id,
    found: answer && filters.q && result ? result.found.length : undefined,
  });
  const tabs = [
    tabFor("Improvements", "improvement", "improvements", undefined, foundImprovements),
    tabFor("Districts", "District", "Districts", "districts", foundDistricts),
    tabFor("Resources", "resource", "resources", "resources", foundResources),
    // Nobody searches in these two.
    tabFor("Neighbours", "District", "Districts", "neighbours"),
    tabFor("Approval", "", "", "approval"),
  ];

  const details = (
    <Opened
      kind={shownImprovement ? "Improvement" : shownDistrict ? "District" : shownResource ? "Resource" : "City"}
      opened={opened}
      inPlaces={3}
      className={styles.building}
    >
      {shownImprovement && (
        <ImprovementDetails
          // Or the focus would stay on a button of the one before it.
          key={shownImprovement.ref.key}
          improvement={shownImprovement}
          improvements={improvements}
          factions={factions}
          player={player}
          helps={filters.helps}
          plan={plan}
          isVersionOfRow={rowKey !== shownImprovement.ref.key}
          outsideFilters={!foundImprovements.found.some(({ building, versions }) => [building, ...versions].includes(shownImprovement))}
          onOpen={open}
        />
      )}
      {answer && shownDistrict && (
        <DistrictDetails
          key={shownDistrict.building.ref.key}
          district={shownDistrict}
          answer={answer}
          factions={factions}
          player={player}
          helps={filters.helps}
          plan={plan}
          outsideFilters={!foundDistricts.found.includes(shownDistrict)}
          onOpen={open}
        />
      )}
      {answer && shownResource && (
        <ResourceDetails
          key={shownResource.ref.key}
          resource={shownResource}
          answer={answer}
          player={player}
          outsideFilters={!foundResources.found.includes(shownResource)}
          onOpen={open}
        />
      )}
      {gone && <WithoutRow key={gone} thing={gone} />}
    </Opened>
  );
  const shared: CityListProps = {
    answer,
    tabs,
    factions,
    filters,
    player,
    // The rows only mark what is in a plan that there is.
    plan: plan?.isKept ? plan : undefined,
    openKey: rowKey,
    opened: details,
    onOpen: open,
    empty: minor.hasFailed ? (
      "What the minor factions bring could not be loaded."
    ) : answer ? (
      <Empty answer={answer} player={player} filters={filters} tabs={tabs} />
    ) : (
      "Loading cities"
    ),
  };
  return (
    <>
      {!view && <Improvements {...shared} result={foundImprovements} districts={filters.helps ? foundDistricts.found : []} />}
      {view === "districts" && <Districts {...shared} result={foundDistricts} />}
      {view === "resources" && <Resources {...shared} result={foundResources} />}
      {/* While it is loaded the list before it stays. */}
      {view === "neighbours" && <Neighbours {...shared} result={foundDistricts} />}
      {view === "approval" && (
        <>
          <TitleLine isLarge title="How Approval works" tabs={{ label: tabsLabel, tabs }}>
            <Choice
              label="Faction"
              all="For every faction"
              options={factions.map(({ key, name }) => ({ value: key, name: `For the ${name}` }))}
              value={faction?.key ?? ""}
              onChange={(key) => adjust({ faction: key || null })}
            />
          </TitleLine>
          <Answer of="rules of Approval">
            <HowApprovalWorks answer={answer} faction={faction} />
          </Answer>
        </>
      )}
      <DoneLine plans={plans} />
    </>
  );
}

interface EmptyProps {
  answer: CitiesAnswer;
  player: Player;
  filters: Filters;
  tabs: ListTab[];
}

function Empty({ answer: { improvements, districts, resources }, player, filters: { q, faction, era, helps }, tabs }: EmptyProps) {
  const { params, adjust } = useAddress();
  const { one } = tabs.find(({ current }) => current)!;
  if (!q && helps) {
    return (
      <>
        {/* Asked what helps, the first list has everything. */}
        {one === "improvement" ? "Nothing" : `No ${one}`} {faction ? `the ${faction.name}` : "a City"} can have{era && ` by Era ${era}`} helps with {nameOfYield(helps)}.{" "}
        {era && <button onClick={() => thenToCount(() => adjust({ era: null }))}>Show later Eras</button>}
      </>
    );
  }
  const all: Filters = { q };
  const view = params.get("view");
  const { found } =
    view === "resources"
      ? findResources(resources, all)
      : view === "districts"
        ? findDistricts(districts, all, player)
        : findImprovements(improvements, all, player);
  const withoutFilters = () => adjust({ faction: null, era: null, helps: null });
  return <NothingFound one={one} question={q} tabs={tabs} onWithoutFilters={found.length > 0 ? withoutFilters : undefined} />;
}
