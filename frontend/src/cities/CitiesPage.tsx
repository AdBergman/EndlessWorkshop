import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { CitiesAnswer } from "@/game/cityTypes";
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
import { usePanel } from "@/parts/usePanel";
import { CityFilters } from "./CityFilters";
import { findBuildings, type Filters } from "./cityList";
import { ImprovementInspector } from "./ImprovementInspector";
import { ImprovementsTable } from "./ImprovementsTable";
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
  const { params, adjust } = useAddress();
  const improvements = answer?.improvements ?? [];

  const faction = factions.find((one) => one.key === params.get("faction"));
  const filters: Filters = {
    q: params.get("q") ?? "",
    faction,
    era: readEra(params.get("era")),
    helps: yieldsToChoose.find((kind) => kind === params.get("helps") && !faction?.noUseFor.includes(kind)),
  };
  const canHave = ({ key }: Ref) => {
    const district = answer?.districts.find(({ building }) => building.ref.key === key);
    return !district || isFor(district.building, faction);
  };
  const player = { faction, canHave };
  const result = findBuildings(improvements, filters, player);

  const panel = usePanel(answer && improvements, false);
  const { shown } = panel;
  const open = (building: Named) => panel.open(building.key);

  return (
    <div className={styles.content}>
      <CityFilters
        factions={factions}
        filters={filters}
        all="improvements"
        amount={improvements.length}
        result={answer && result}
      />
      {filters.helps && <p className={own.rule}>Each improvement once in every City</p>}
      <div className={`${styles.workspace} ${own.workspace} ${panel.isOpen ? styles.withPanel : ""}`}>
        <ImprovementsTable
          answer={answer}
          factions={factions}
          filters={filters}
          player={player}
          found={result.found}
          openKey={shown?.ref.key}
          isNarrow={panel.isOpen && !panel.covering}
          onOpen={open}
          empty={answer ? <Empty filters={filters} onLaterEras={() => adjust({ era: null })} /> : "Loading improvements"}
        />
        {panel.isOpen && (
          <Inspector
            label="City inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={panel.covering}
            openButton={panel.openButton}
            onBack={panel.onBack}
            onClose={panel.onClose}
          >
            {shown && (
              <ImprovementInspector
                improvement={shown}
                improvements={improvements}
                player={player}
                outsideFilters={!result.found.includes(shown)}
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
      {era && <button onClick={onLaterEras}>Show later Eras</button>}
    </>
  );
}
