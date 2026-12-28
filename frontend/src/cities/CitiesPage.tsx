import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { playerOf, type Player } from "@/game/buildings/forPlayer";
import type { Building, CitiesAnswer, Resource } from "@/game/cityTypes";
import { readEra } from "@/game/eras";
import { nameOfYield, yieldsToChoose } from "@/game/helpsWith";
import { useAnswer, useExtra } from "@/game/load";
import type { Named } from "@/game/named";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import { DoneLine } from "@/game/plan/DoneLine";
import { planOf, readPlans } from "@/game/plan/keptPlans";
import { usePlans } from "@/game/plan/usePlans";
import type { SearchResult } from "@/game/sentences";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import type { Approval, InfoAnswer } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import art from "@/parts/art/cities.webp";
import smallArt from "@/parts/art/cities-small.webp";
import { Banner } from "@/parts/Banner";
import { countOf } from "@/parts/countOf";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import { useKept } from "@/parts/useKept";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanel } from "@/parts/usePanel";
import { CityFilters } from "./CityFilters";
import { asDistrictEntry, asEntries, findDistricts, findImprovements, type Filters } from "./cityList";
import { DistrictInspector } from "./DistrictInspector";
import { levelsForOthers } from "./districtRules";
import { DistrictsTable } from "./DistrictsTable";
import { FromFactions } from "./FromFactions";
import { HowApprovalWorks } from "./HowApprovalWorks";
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
import { allOf, boosterInWords, tradingInWords } from "./words";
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
  const cities = useAnswer<CitiesAnswer>("/cities");
  const info = useAnswer<InfoAnswer>("/info");
  // Without the faction of the address the list would be another one for a moment.
  const answer = info && cities;
  const factions = info?.majorFactions ?? [];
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
  const player = playerOf(faction, districts);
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
  const approval = useExtra<Approval>(!view || view === "districts" ? "/approval" : undefined);

  // A link names only the thing, so the list is found by it. An Extractor stands with what it digs up.
  const dug = resources.find(({ extractor }) => extractor && extractor.ref.key === openKey);
  if (dug) return <Navigate to={addressWith({ view: "resources", open: dug.ref.key })} replace />;
  const home = shownDistrict ? "districts" : shownResource && "resources";
  if (home && !view && !filters.helps) return <Navigate to={addressWith({ view: home })} replace />;

  const tabFor = (name: string, one: string, many: string, id: (typeof views)[number] | undefined, { found }: SearchResult<unknown>): ListTab => ({
    name,
    one,
    many,
    address: addressWith({ view: id, open: null }),
    current: view === id,
    // Nobody searches in the grid.
    found: answer && filters.q && id !== "neighbours" ? found.length : undefined,
  });
  const tabs = [
    tabFor("Improvements", "improvement", "improvements", undefined, foundImprovements),
    tabFor("Districts", "District", "Districts", "districts", foundDistricts),
    tabFor("Neighbours", "District", "Districts", "neighbours", foundDistricts),
    tabFor("Resources", "resource", "resources", "resources", foundResources),
  ];

  const boosterRule = answer && boosterInWords(answer.resourceRules);
  const aboutBoosters = boosterRule && (
    <Part title="Resource Boosters">
      <p>{boosterRule}</p>
    </Part>
  );
  const shared = {
    factions,
    filters,
    player,
    // The rows only mark what is in a plan that there is.
    plan: plan?.isKept ? plan : undefined,
    openKey: shown?.ref.key,
    onOpen: open,
    empty: answer ? <Empty answer={answer} player={player} filters={filters} tabs={tabs} /> : "Loading cities",
  };
  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs label="What a City can build" tabs={tabs} />
      </div>
      {view === "resources" && (
        <ResourceFilters filters={filters} amount={resources.length} result={answer && foundResources} />
      )}
      {isGrid && (
        <NeighbourFilters
          factions={factions}
          filters={filters}
          count={answer && (isOneByOne ? "" : countOf(grid.rows.length, districts.length, "Districts"))}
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
                amount: asEntries(improvements).length,
                result: answer && foundImprovements,
                found: foundImprovements.found,
              })}
        />
      )}
      {(!view || view === "districts") && (
        <div className={own.rules}>
          {view && (answer ? <LevelRule answer={answer} player={player} onOpen={open} /> : <HowItWorks title="How Districts work" />)}
          {!view && filters.helps && (
            <HowItWorks sentence="Once in every City, unless it says One per Empire" title="How Boosters work">
              {foundResources.found.length > 0 && aboutBoosters}
            </HowItWorks>
          )}
          <HowApprovalWorks
            approval={answer && approval}
            improvements={improvements}
            districts={districts}
            faction={faction}
            isAskedFor={filters.helps === "approval"}
            onOpen={open}
          />
        </div>
      )}
      {approval && (!view || view === "districts") && filters.helps === "approval" && (
        <FromFactions lines={approval.fromFactions} faction={faction} />
      )}
      {view === "resources" && (
        <HowItWorks sentence={answer ? tradingInWords(answer.resourceRules) : <span className={own.coming} />} title="How resources work">
          <Part title="Marketplace">
            <p>The price falls as the stock grows and rises with each one bought.</p>
          </Part>
          {aboutBoosters}
        </HowItWorks>
      )}
      {isGrid && (
        <HowItWorks
          sentence={
            <>
              <strong>each</strong>: every one of them counts
            </>
          }
          title="How neighbours work"
        >
          <Part title="What counts">
            <p>Without "each" one is enough, and a second changes nothing.</p>
            {!isOneByOne && <p>A row says what a District gets from what stands beside it, a column what a District does to those around it.</p>}
          </Part>
          {!isOneByOne && untouched.length > 0 && (
            <Part title="Not in the table">
              <p>No neighbour gives anything to {allOf(untouched.map(({ building }) => building.ref.name))}.</p>
            </Part>
          )}
        </HowItWorks>
      )}
      <div className={`${styles.workspace} ${isGrid ? own.manyColumns : ""} ${panel.isOpen ? styles.withPanel : ""}`}>
        {view === "districts" && <DistrictsTable {...shared} found={foundDistricts.found} />}
        {isGrid && !isOneByOne && (
          <NeighbourGrid {...shared} grid={grid} faction={faction} empty={answer ? "No neighbour changes what these Districts give." : "Loading cities"} />
        )}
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
        <Inspector kind={shownImprovement ? "Improvement" : shownDistrict ? "District" : shownResource ? "Resource" : "City"} panel={panel}>
          {shownImprovement && (
            <ImprovementInspector
              // Or the focus would stay on a button of the one before it.
              key={shownImprovement.ref.key}
              improvement={shownImprovement}
              improvements={improvements}
              factions={factions}
              player={player}
              plan={plan}
              outsideFilters={!foundImprovements.found.some(({ building, versions }) => [building, ...versions].includes(shownImprovement))}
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
          {panel.gone && <WithoutRow key={panel.gone} thing={panel.gone} />}
        </Inspector>
      </div>
      <DoneLine plans={plans} />
    </div>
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
