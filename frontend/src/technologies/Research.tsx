import type { ReactNode } from "react";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { nameOfYield, yieldsToChoose } from "@/game/helpsWith";
import { HelpsWithButtons } from "@/game/HelpsWithButtons";
import { isFor } from "@/game/isFor";
import { MyGameButton } from "@/game/MyGameButton";
import { NothingFound } from "@/game/NothingFound";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { eraAt, priceAt, startingOf } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { DataTable } from "@/parts/DataTable";
import { FilterLine } from "@/parts/FilterLine";
import { GroupHeading } from "@/parts/GroupHeading";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { technologyColumns } from "./columns";
import { EraHeading } from "./EraHeading";
import { EraLine } from "./EraLine";
import { placeOnTop } from "./eraPlace";
import { findTechnologies, usualPrice, type Filters } from "./technologyList";
import { isSaver, whatHelps } from "./whatHelps";

const allEras = Array.from({ length: erasToChoose }, (_, index) => index + 1);

interface ResearchProps extends TechnologiesAnswer {
  /** False while something is on the way that the list needs. */
  isThere: boolean;
  factions: MajorFaction[];
  filters: Filters;
  result: SearchResult<Technology>;
  /** Undefined without a faction. */
  plan?: OpenPlan;
  openKey?: string;
  onOpen: (technology: Named) => void;
  /** Puts the table beside the inspector. */
  layout: (table: ReactNode) => ReactNode;
}

/** Everything that can be researched, Era by Era. */
export function Research(props: ResearchProps) {
  const { isThere, technologies, priceLists, eras, factions, filters, result, plan, openKey, onOpen, layout } = props;
  const { q, field, faction, question } = filters;
  const helps = question && nameOfYield(question.kind);
  const { adjust } = useAddress();
  const [{ technologies: mine }] = useMyGame();
  // What is left of the list moves, so the reader stays at the Era that is at the top now.
  const filter = (changes: AddressChanges) => adjust(changes, placeOnTop());
  const rows = isThere ? result.found : [];
  // What only makes something cheaper stands last.
  const savers = question ? rows.filter((technology) => isSaver(whatHelps(technology, question))) : [];
  const others = rows.filter((technology) => !savers.includes(technology));
  const isHidden = rows.length === 0 && findTechnologies(technologies, { q, field: "" }).found.length > 0;

  const ofFaction = technologies.filter((technology) => isFor(technology, faction));
  const usualPrices = new Map(allEras.map((era) => [era, usualPrice(ofFaction, era)]));
  const startingOnes = faction && startingOf(technologies, faction).length;
  const groups = allEras.map((era) => {
    const some = others.filter((technology) => technology.era === era);
    const ofEra = ofFaction.filter((technology) => technology.era === era);
    // Most of an Era have the same price.
    const usual = ofEra.find((technology) => technology.lowestPrice === usualPrices.get(era));
    const isOpen = mine !== undefined && era <= eraAt(mine, eras);
    return {
      id: placeOfEra(era),
      rows: some,
      heading: (
        <EraHeading
          era={era}
          start={eras.find((one) => one.era === era)}
          faction={faction}
          startingOnes={startingOnes}
          price={usualPrices.get(era)}
          nextPrice={isOpen && usual ? priceAt(usual, mine, priceLists) : undefined}
          nothing={some.length > 0 ? undefined : helps ? `nothing here helps with ${helps}` : "nothing here with these filters"}
          planned={plan && ofEra.filter(({ ref }) => plan.stepOf(ref)).length}
          onAddAll={plan && (() => plan.addAll(some.filter((technology) => isFor(technology, faction))))}
        />
      ),
    };
  });
  const fromQuests = others.filter((technology) => !technology.era);
  if (fromQuests.length > 0) {
    groups.push({ id: "from-quests", rows: fromQuests, heading: <strong className="kicker">From quests</strong> });
  }
  if (savers.length > 0) groups.push({ id: "saves", rows: savers, heading: <GroupHeading title={`Saves ${helps}`} /> });

  return (
    <>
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
        always={
          <HelpsWithButtons
            kinds={yieldsToChoose.filter((kind) => !faction?.noUseFor.includes(kind))}
            chosen={question?.kind}
            onChoose={(kind) => filter({ helps: kind })}
          />
        }
        filters={[
          { name: "faction", words: faction?.name },
          { name: "field", words: field },
        ]}
        onRemove={(name) => filter({ [name]: null })}
        onReset={() => filter({ q: null, faction: null, field: null, helps: null })}
        count={isThere ? `${rows.length} ${rows.length === 1 ? "technology" : "technologies"}` : undefined}
      >
        <MyGameButton />
      </FilterLine>
      <EraLine isThere={isThere} eras={eras} plan={plan} filters={[faction?.key, field, q, question?.kind].join()} />
      <SearchNotes
        result={result}
        inside={`for ${faction?.name}`}
        all="factions"
        onShowMore={() => filter({ faction: null })}
      />
      {layout(
        <DataTable
          label="Technologies"
          hideTitles
          columns={technologyColumns({ factions, faction, question, plan, usualPrices, onOpen })}
          rows={rows}
          groups={rows.length > 0 ? groups : undefined}
          rowKey={(technology) => technology.ref.key}
          openKey={openKey}
          empty={
            isThere ? (
              <NothingFound
                one="technology"
                question={q}
                onWithoutFilters={isHidden ? () => filter({ faction: null, field: null, helps: null }) : undefined}
              />
            ) : (
              "Loading technologies"
            )
          }
        />,
      )}
    </>
  );
}
