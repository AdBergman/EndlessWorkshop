import { useAddress, type AddressChanges } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { useAnswer } from "@/game/load";
import { MyGameButton } from "@/game/MyGameButton";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import art from "@/parts/art/technologies.webp";
import smallArt from "@/parts/art/technologies-small.webp";
import { Banner } from "@/parts/Banner";
import { DataTable } from "@/parts/DataTable";
import { FilterLine } from "@/parts/FilterLine";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { usePanel } from "@/parts/usePanel";
import { technologyColumns } from "./columns";
import { EraHeading } from "./EraHeading";
import { EraLine } from "./EraLine";
import { placeOnTop } from "./eraPlace";
import { factionsOf, inPageOrder, isFor, matching, startingOf, usualPrice } from "./technologyList";
import { TechnologyInspector } from "./TechnologyInspector";
import ownStyles from "./TechnologiesPage.module.css";

export default function TechnologiesPage() {
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Research" title="Technologies" art={art} smallArt={smallArt} low />
      <Answer of="technologies">
        <Technologies />
      </Answer>
    </main>
  );
}

const nothingYet: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };
const eras = Array.from({ length: erasToChoose }, (_, index) => index + 1);

function Technologies() {
  const answer = useAnswer<TechnologiesAnswer>("/technologies");
  const { params, place, addressWith, adjust } = useAddress();
  const known = answer ?? nothingYet;
  const technologies = inPageOrder(known.technologies);
  const factions = factionsOf(technologies);
  const faction = factions.find((one) => one.key === params.get("faction"));
  const [q, field] = [params.get("q") ?? "", params.get("field") ?? ""];
  const found = matching(technologies, { q, field, faction });
  const rows = found.technologies;

  const ofPlace = rows.find((technology) => technology.era && `#${placeOfEra(technology.era)}` === place);
  const panel = usePanel(answer && technologies, ofPlace ?? rows[0]);
  const { shown } = panel;

  // What is left of the list moves, so the reader stays at the Era that is at the top now.
  const filter = (changes: AddressChanges) => adjust(changes, placeOnTop());

  const ofFaction = technologies.filter((technology) => isFor(technology, faction));
  const usualPrices = new Map(eras.map((era) => [era, usualPrice(ofFaction, era)]));
  const groups = eras.map((era) => {
    const some = rows.filter((technology) => technology.era === era);
    return {
      id: placeOfEra(era),
      rows: some,
      heading: (
        <EraHeading
          era={era}
          start={known.eras.find((one) => one.era === era)}
          faction={faction}
          startingOnes={faction && startingOf(technologies, faction).length}
          price={usualPrices.get(era)}
          isEmpty={some.length === 0}
        />
      ),
    };
  });
  const fromQuests = rows.filter((technology) => !technology.era);

  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="Views of the technologies"
          tabs={[
            { name: "Research", address: addressWith({ view: null }), current: true },
            { name: "Plan", address: "/tech?view=old", current: false },
          ]}
        />
      </div>
      <FilterLine
        search={
          <SearchBox
            label="Search technologies and what they open"
            placeholder="Names and what they open: Bridge"
            value={q}
            onChange={(typed) => filter({ q: typed })}
          />
        }
        choices={
          <>
            <Choice
              label="Faction"
              all="All factions"
              options={factions.map(({ key, name }) => ({ value: key, name }))}
              value={faction?.key ?? ""}
              onChange={(key) => filter({ faction: key })}
            />
            <Choice
              label="Field"
              all="All fields"
              options={[...new Set(technologies.map((technology) => technology.field))]
                .sort((a, b) => a.localeCompare(b, "en"))
                .map((name) => ({ value: name, name }))}
              value={field}
              onChange={(name) => filter({ field: name })}
            />
          </>
        }
        filters={[
          { name: "faction", words: faction?.name },
          { name: "field", words: field },
        ]}
        onRemove={(name) => filter({ [name]: null })}
        onReset={() => filter({ q: null, faction: null, field: null })}
        count={answer && `${rows.length} ${rows.length === 1 ? "technology" : "technologies"}`}
      >
        <MyGameButton />
      </FilterLine>
      <EraLine isThere={answer !== undefined} hasFaction={faction !== undefined} filters={[faction?.key, field, q].join()} />
      {faction && (found.fromOthers.length > 0 || found.moreOfOthers > 0) && (
        <p className={ownStyles.note} role="status">
          {found.fromOthers.map((part) => `${part}: not for ${faction.name}, shown from all factions. `)}
          {found.moreOfOthers > 0 && (
            <>
              {found.moreOfOthers} more for other factions:{" "}
              <button className="quiet" onClick={() => filter({ faction: null })}>
                show
              </button>
            </>
          )}
        </p>
      )}
      <div className={`${styles.workspace} ${panel.isOpen ? styles.withPanel : ""}`}>
        <DataTable
          label="Technologies"
          hideTitles
          columns={technologyColumns({ factions, faction, usualPrices, onOpen: (technology) => panel.open(technology.key) })}
          rows={rows}
          groups={answer && [...groups, ...(fromQuests.length > 0 ? [{ id: "from-quests", heading: <FromQuests />, rows: fromQuests }] : [])]}
          rowKey={(technology) => technology.ref.key}
          openKey={shown?.ref.key}
          empty={answer ? "No matches. Try fewer filters." : "Loading technologies"}
        />
        {panel.isOpen && (
          <Inspector
            label="Technology inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={panel.covering}
            openButton={panel.openButton}
            onBack={panel.onBack}
            onClose={panel.onClose}
          >
            {shown && (
              <TechnologyInspector
                technology={shown}
                technologies={technologies}
                factions={factions}
                faction={faction}
                outsideFilters={!rows.includes(shown)}
                onOpen={(technology) => panel.open(technology.key)}
              />
            )}
            {panel.isGone && <p>This technology is not in the current game data.</p>}
          </Inspector>
        )}
      </div>
    </div>
  );
}

function FromQuests() {
  return <strong className="kicker">From quests</strong>;
}
