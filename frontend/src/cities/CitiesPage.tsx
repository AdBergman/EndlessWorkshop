import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { readEra } from "@/game/eras";
import { nameOfYield, yieldsToChoose } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { useAnswer } from "@/game/load";
import type { Named } from "@/game/named";
import type { InfoAnswer, Ref } from "@/game/types";
import art from "@/parts/art/cities.webp";
import smallArt from "@/parts/art/cities-small.webp";
import { Banner } from "@/parts/Banner";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { thenToCount } from "@/parts/thenToCount";
import { usePanel } from "@/parts/usePanel";
import { CityFilters } from "./CityFilters";
import { asDistrictEntry, findDistricts, findImprovements, type Filters } from "./cityList";
import { DistrictInspector } from "./DistrictInspector";
import { DistrictsTable } from "./DistrictsTable";
import { ImprovementInspector } from "./ImprovementInspector";
import { ImprovementsTable } from "./ImprovementsTable";
import { LevelRule } from "./LevelRule";
import own from "./CitiesPage.module.css";

export default function CitiesPage() {
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Empire" title="Cities" art={art} smallArt={smallArt} low />
      <Answer of="cities">
        <Cities />
      </Answer>
    </main>
  );
}

function Cities() {
  const answer = useAnswer<CitiesAnswer>("/cities");
  const factions = useAnswer<InfoAnswer>("/info")?.majorFactions ?? [];
  const { params, addressWith, adjust } = useAddress();
  const { improvements = [], districts = [] } = answer ?? {};
  const isDistricts = params.get("view") === "districts";

  const faction = factions.find((one) => one.key === params.get("faction"));
  const filters: Filters = {
    q: params.get("q") ?? "",
    faction,
    era: readEra(params.get("era")),
    helps: yieldsToChoose.find((kind) => kind === params.get("helps") && !faction?.noUseFor.includes(kind)),
  };
  const canHave = ({ key }: Ref) => {
    const district = districts.find(({ building }) => building.ref.key === key);
    return !district || isFor(district.building, faction);
  };
  const player = { faction, canHave };
  const foundImprovements = findImprovements(improvements, filters, player);
  const foundDistricts = findDistricts(districts, filters, player);
  // Who asks what helps gets the Districts in the same list.
  const listed: Building[] = [
    ...(isDistricts ? [] : foundImprovements.found),
    ...(isDistricts || filters.helps ? foundDistricts.found.map((district) => district.building) : []),
  ];

  const panel = usePanel(answer && [...improvements, ...districts.map((district) => district.building)], false);
  const { shown } = panel;
  const shownDistrict = districts.find((district) => district.building === shown);
  const open = (building: Named) => panel.open(building.key);

  // A link names only the thing, so the list is found by it.
  if (shownDistrict && !isDistricts && !filters.helps) return <Navigate to={addressWith({ view: "districts" })} replace />;

  const shared = {
    factions,
    filters,
    player,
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
            { name: "Improvements", address: addressWith({ view: null, open: null }), current: !isDistricts },
            { name: "Districts", address: addressWith({ view: "districts", open: null }), current: isDistricts },
          ]}
        />
      </div>
      <CityFilters
        factions={factions}
        filters={filters}
        {...(isDistricts
          ? { all: "Districts", amount: districts.length, result: answer && foundDistricts, found: foundDistricts.found.map(asDistrictEntry) }
          : {
              all: "improvements",
              amount: improvements.length,
              result: answer && foundImprovements,
              found: foundImprovements.found.map((building) => ({ building })),
            })}
      />
      {answer && isDistricts && <LevelRule answer={answer} player={player} onOpen={open} />}
      {filters.helps && !isDistricts && <p className={own.rule}>Once in every City, unless it says One per Empire</p>}
      <div className={`${styles.workspace} ${own.workspace} ${panel.isOpen ? styles.withPanel : ""}`}>
        {isDistricts ? (
          <DistrictsTable {...shared} found={foundDistricts.found} />
        ) : (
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
            {shown && !shownDistrict && (
              <ImprovementInspector
                // Or the focus would stay on a button of the one before it.
                key={shown.ref.key}
                improvement={shown}
                improvements={improvements}
                factions={factions}
                player={player}
                outsideFilters={!listed.includes(shown)}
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
                outsideFilters={!listed.includes(shownDistrict.building)}
                onOpen={open}
              />
            )}
            {panel.isGone && <p>This building is not in the current game data.</p>}
          </Inspector>
        )}
      </div>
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
