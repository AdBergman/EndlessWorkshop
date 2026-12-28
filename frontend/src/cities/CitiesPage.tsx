import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { Building, CitiesAnswer, Resource } from "@/game/cityTypes";
import { readEra } from "@/game/eras";
import { nameOfYield, yieldsToChoose } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { useAnswer, useExtra } from "@/game/load";
import type { Named } from "@/game/named";
import { DoneLine } from "@/game/plan/DoneLine";
import { planOf, readPlans } from "@/game/plan/keptPlans";
import { usePlans } from "@/game/plan/usePlans";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import type { InfoAnswer, Ref } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import art from "@/parts/art/cities.webp";
import smallArt from "@/parts/art/cities-small.webp";
import { Banner } from "@/parts/Banner";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import { useKept } from "@/parts/useKept";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanel } from "@/parts/usePanel";
import { CityFilters } from "./CityFilters";
import { asDistrictEntry, findDistricts, findImprovements, type Filters } from "./cityList";
import { DistrictInspector } from "./DistrictInspector";
import { levelsForOthers } from "./districtRules";
import { DistrictsTable } from "./DistrictsTable";
import { ImprovementInspector } from "./ImprovementInspector";
import { ImprovementsTable } from "./ImprovementsTable";
import { LevelRule } from "./LevelRule";
import { LevelsForOthers } from "./LevelsForOthers";
import { NeighbourFilters } from "./NeighbourFilters";
import { NeighbourGrid, OneDistrict } from "./NeighbourGrid";
import { ResourceFilters } from "./ResourceFilters";
import { ResourceInspector } from "./ResourceInspector";
import { findResources } from "./resourceList";
import { ResourcesTable } from "./ResourcesTable";
import { gridOf } from "./whatStandsBeside";
import { allOf, tradingInWords } from "./words";
import own from "./CitiesPage.module.css";

export default function CitiesPage() {
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Empire" title="Cities" art={art} smallArt={smallArt} />
      <Answer of="cities">
        <Cities />
      </Answer>
    </main>
  );
}

const noTechnologies: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };

/** The lists beside the first one, as they stand in the address. */
const views = ["districts", "neighbours", "resources"] as const;

function Cities() {
  const answer = useAnswer<CitiesAnswer>("/cities");
  const factions = useAnswer<InfoAnswer>("/info")?.majorFactions ?? [];
  const { params, addressWith, adjust } = useAddress();
  const { improvements = [], districts = [], resources = [] } = answer ?? {};
  const view = views.find((one) => one === params.get("view"));

  const faction = factions.find((one) => one.key === params.get("faction"));
  // The grid is read as a whole, for what a player can build.
  const isGrid = view === "neighbours";
  const filters: Filters = {
    q: (!isGrid && params.get("q")) || "",
    faction,
    era: readEra(params.get("era")),
    helps: yieldsToChoose.find((kind) => !isGrid && kind === params.get("helps") && !faction?.noUseFor.includes(kind)),
  };
  const canHave = ({ key }: Ref) => {
    const district = districts.find(({ building }) => building.ref.key === key);
    return !district || isFor(district.building, faction);
  };
  const player = { faction, canHave };
  const foundImprovements = findImprovements(improvements, filters, player);
  const foundDistricts = findDistricts(districts, filters, player);
  const foundResources = findResources(resources, filters);

  // It has no room on a phone, which shows one District at a time.
  const isOneByOne = useMedia(phone);
  const grid = gridOf(foundDistricts.found, faction);
  const one = foundDistricts.found.find(({ building }) => building.ref.key === params.get("district")) ?? grid.rows[0];
  const untouched = foundDistricts.found.filter((district) => !grid.rows.includes(district));

  const panel = usePanel<Building | Resource>(
    answer && [...improvements, ...districts.map((district) => district.building), ...resources],
    false,
  );
  const { shown } = panel;
  const openKey = params.get("open");
  const shownImprovement = improvements.find((improvement) => improvement === shown);
  const shownDistrict = districts.find((district) => district.building === shown);
  const shownResource = resources.find((resource) => resource === shown);
  const open = (thing: Named) => panel.open(thing.key);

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

  const shared = {
    factions,
    filters,
    player,
    // The rows only mark what is in a plan that there is.
    plan: plan?.isKept ? plan : undefined,
    openKey: shown?.ref.key,
    onOpen: open,
    empty: answer ? <Empty filters={filters} onLaterEras={() => adjust({ era: null })} /> : "Loading cities",
  };
  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="What a City can build"
          tabs={[
            { name: "Improvements", address: addressWith({ view: null, open: null }), current: !view },
            { name: "Districts", address: addressWith({ view: "districts", open: null }), current: view === "districts" },
            { name: "Neighbours", address: addressWith({ view: "neighbours", open: null }), current: isGrid },
            { name: "Resources", address: addressWith({ view: "resources", open: null }), current: view === "resources" },
          ]}
        />
      </div>
      {view === "resources" && (
        <ResourceFilters filters={filters} count={answer && `${foundResources.found.length} of ${resources.length} resources`} />
      )}
      {isGrid && (
        <NeighbourFilters
          factions={factions}
          filters={filters}
          count={answer && (isOneByOne ? "" : `${grid.rows.length} of ${districts.length} Districts`)}
        >
          {isOneByOne && (
            <Choice
              label="What I build"
              options={foundDistricts.found.map(({ building: { ref } }) => ({ value: ref.key, name: ref.name }))}
              value={one?.building.ref.key ?? ""}
              onChange={(key) => adjust({ district: key })}
            />
          )}
        </NeighbourFilters>
      )}
      {(!view || view === "districts") && (
        <CityFilters
          factions={factions}
          filters={filters}
          {...(view === "districts"
            ? { all: "Districts", amount: districts.length, result: answer && foundDistricts, found: foundDistricts.found.map(asDistrictEntry) }
            : {
                all: "improvements",
                amount: improvements.length,
                result: answer && foundImprovements,
                found: foundImprovements.found.map((building) => ({ building })),
              })}
        />
      )}
      {answer && view === "districts" && <LevelRule answer={answer} player={player} onOpen={open} />}
      {answer && view === "resources" && (
        <p className={own.rule}>
          {tradingInWords(answer.resourceRules)} The price falls as the stock grows and rises with each one bought.
        </p>
      )}
      {answer && isGrid && (
        <p className={own.rule}>
          {!isOneByOne && "A row says what a District gets from what stands beside it, a column what a District does to those around it. "}
          <strong>each</strong>: every one of them counts. Without it one is enough, and a second changes nothing.
          {!isOneByOne && untouched.length > 0 && ` No neighbour gives anything to ${allOf(untouched.map(({ building }) => building.ref.name))}.`}
        </p>
      )}
      {!view && filters.helps && <p className={own.rule}>Once in every City, unless it says One per Empire</p>}
      <div className={`${styles.workspace} ${own.workspace} ${isGrid ? own.manyColumns : ""} ${panel.isOpen ? styles.withPanel : ""}`}>
        {view === "districts" && <DistrictsTable {...shared} found={foundDistricts.found} />}
        {isGrid && !isOneByOne && <NeighbourGrid {...shared} grid={grid} />}
        {isGrid && isOneByOne && (
          <div>
            <OneDistrict {...shared} district={one} sides={one ? grid.sidesOf(one) : []} />
            {one && <LevelsForOthers steps={levelsForOthers(one, foundDistricts.found, faction)} />}
          </div>
        )}
        {view === "resources" && <ResourcesTable {...shared} answer={answer} found={foundResources.found} />}
        {!view && (
          <ImprovementsTable
            {...shared}
            answer={answer}
            found={foundImprovements.found}
            districts={filters.helps ? foundDistricts.found : []}
            isNarrow={panel.isOpen && !panel.covering}
          />
        )}
        {panel.isOpen && (
          <Inspector
            label="City inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={panel.covering}
            openButton={panel.openButton}
            onBack={panel.onBack}
            onClose={panel.onClose}
          >
            {shownImprovement && (
              <ImprovementInspector
                // Or the focus would stay on a button of the one before it.
                key={shownImprovement.ref.key}
                improvement={shownImprovement}
                improvements={improvements}
                factions={factions}
                player={player}
                plan={plan}
                outsideFilters={!foundImprovements.found.includes(shownImprovement)}
                onOpen={open}
              />
            )}
            {answer && shownDistrict && (
              <DistrictInspector
                key={shownDistrict.building.ref.key}
                district={shownDistrict}
                answer={answer}
                factions={factions}
                player={player}
                plan={plan}
                outsideFilters={!foundDistricts.found.includes(shownDistrict)}
                onOpen={open}
              />
            )}
            {answer && shownResource && (
              <ResourceInspector
                key={shownResource.ref.key}
                resource={shownResource}
                answer={answer}
                // The list of the resources says it above, unless the panel covers that.
                trading={view === "resources" && !panel.covering ? undefined : tradingInWords(answer.resourceRules)}
                player={player}
                outsideFilters={!foundResources.found.includes(shownResource)}
                onOpen={open}
              />
            )}
            {panel.isGone && openKey && <WithoutRow key={openKey} thing={openKey} />}
          </Inspector>
        )}
      </div>
      <DoneLine plans={plans} />
    </div>
  );
}

function Empty({ filters: { q, faction, era, helps }, onLaterEras }: { filters: Filters; onLaterEras: () => void }) {
  if (q || !helps) return "No matches. Try fewer filters.";
  return (
    <>
      Nothing {faction ? `the ${faction.name}` : "a City"} can have{era && ` by Era ${era}`} helps with {nameOfYield(helps)}.{" "}
      {era && <button onClick={() => thenToCount(onLaterEras)}>Show later Eras</button>}
    </>
  );
}
