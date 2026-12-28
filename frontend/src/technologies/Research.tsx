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
import { eraAt, priceAt } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { FilterLine } from "@/parts/FilterLine";
import { GroupHeading } from "@/parts/GroupHeading";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { technologyColumns } from "./columns";
import { EraExtras, EraHeading } from "./EraHeading";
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
  const { q, field, faction, isOwn, question } = filters;
  const helps = question && nameOfYield(question.kind);
  const { adjust, go, place } = useAddress();
  const onPhone = useMedia(phone);
  const [game] = useMyGame();
  // Every faction starts with other ones, so it counts for a chosen one only.
  const mine = faction && game.technologies;
  // What is left of the list moves, so the reader stays at the Era that is at the top now.
  const filter = (changes: AddressChanges) => adjust(changes, placeOnTop());
  // On a phone the filters stand far above the reader's Era. Whoever has chosen one goes on there.
  const myPlace = place || (game.era ? `#${placeOfEra(game.era)}` : "");
  const choose = (name: string, value: string | undefined) =>
    adjust({ [name]: value }, placeOnTop() || (onPhone && value ? myPlace : ""));
  const rows = isThere ? result.found : [];
  // What only makes something cheaper stands last.
  const savers = question ? rows.filter((technology) => isSaver(whatHelps(technology, question))) : [];
  const others = rows.filter((technology) => !savers.includes(technology));
  const isHidden = rows.length === 0 && findTechnologies(technologies, { q, field: "" }).found.length > 0;

  const ofFaction = technologies.filter((technology) => isFor(technology, faction));
  const usualPrices = new Map(allEras.map((era) => [era, usualPrice(ofFaction, era)]));
  const groups = allEras.map((era): RowGroup<Technology> => {
    const start = eras.find((one) => one.era === era);
    const some = others.filter((technology) => technology.era === era);
    const ofEra = ofFaction.filter((technology) => technology.era === era);
    // Most of an Era have the same price.
    const usual = ofEra.find((technology) => technology.lowestPrice === usualPrices.get(era));
    const isOpen = mine !== undefined && era <= eraAt(mine, eras);
    const brings = start && faction ? start.brings.filter((one) => isFor(one, faction)) : [];
    const addAll = plan && some.length > 0 ? () => plan.addAll(some.filter((technology) => isFor(technology, faction))) : undefined;
    const extras = (brings.length > 0 || addAll) && <EraExtras era={era} brings={brings} onAddAll={addAll} />;
    return {
      id: placeOfEra(era),
      rows: some,
      heading: (
        <EraHeading
          era={era}
          amount={some.length}
          start={start}
          price={usualPrices.get(era)}
          nextPrice={isOpen && usual ? priceAt(usual, mine, priceLists) : undefined}
          planned={plan && ofEra.filter(({ ref }) => plan.stepOf(ref)).length}
        >
          {!onPhone && extras}
        </EraHeading>
      ),
      // There the heading has room for one line only.
      under: onPhone && extras,
    };
  });
  const fromQuests = others.filter((technology) => !technology.era);
  if (fromQuests.length > 0) {
    groups.push({ id: "from-quests", rows: fromQuests, heading: <GroupHeading title="From quests" amount={fromQuests.length} /> });
  }
  if (savers.length > 0) {
    groups.push({ id: "saves", rows: savers, heading: <GroupHeading title={`Saves ${helps}`} amount={savers.length} /> });
  }

  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search technologies and what they open"
            example="Names and what they open: Bridge"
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
              onChange={(key) => choose("faction", key)}
            />
            <Choice
              label="Field"
              all="All fields"
              options={[...new Set(technologies.map((technology) => technology.field))]
                .sort((a, b) => a.localeCompare(b, "en"))
                .map((name) => ({ value: name, name }))}
              value={field}
              onChange={(name) => choose("field", name)}
            />
          </>
        }
        always={
          <HelpsWithButtons
            kinds={yieldsToChoose.filter((kind) => !faction?.noUseFor.includes(kind))}
            chosen={question?.kind}
            onChoose={(kind) => choose("helps", kind)}
          />
        }
        filters={[
          { name: "faction", words: faction?.name },
          { name: "field", words: field },
          { name: "own", words: isOwn ? `What only the ${faction?.name} have` : undefined, chipOnly: true },
        ]}
        onRemove={(name) => filter({ [name]: null })}
        onReset={() => filter({ q: null, faction: null, field: null, own: null, helps: null })}
        count={isThere ? countOf(rows.length, technologies.length, "technologies") : undefined}
      >
        <MyGameButton />
      </FilterLine>
      <EraLine isThere={isThere} eras={eras} plan={plan} />
      <SearchNotes
        result={result}
        inside={`for ${faction?.name}`}
        all="factions"
        onShowMore={() => go({ faction: null, own: null }, undefined, placeOnTop())}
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
                onWithoutFilters={isHidden ? () => filter({ faction: null, field: null, own: null, helps: null }) : undefined}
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
