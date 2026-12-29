import type { ReactNode } from "react";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import { openPopup } from "@/app/usePopup";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { nameOfYield } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { useExtra } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { eraAt, nextEra, priceAt } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import { SearchNotes } from "@/game/SearchNotes";
import { TakeAlong } from "@/game/TakeAlong";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import type { MajorFaction, YieldKind } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Notes } from "@/parts/HowItWorks";
import { sorted, sortingFrom } from "@/parts/sorted";
import type { Tab } from "@/parts/Tabs";
import { thenToCount } from "@/parts/thenToCount";
import { phone, useMedia } from "@/parts/useMedia";
import { technologyColumns } from "./columns";
import { EraExtras, EraHeading } from "./EraHeading";
import { EraChoice } from "./EraChoice";
import { EraLink } from "./EraLink";
import { placeOnTop } from "./eraPlace";
import { HowResearchWorks } from "./HowResearchWorks";
import styles from "./Research.module.css";
import { noFilters, ResearchFilters } from "./ResearchFilters";
import { takenRows } from "./taken";
import { findTechnologies, usualPrice, type Filters } from "./technologyList";
import { isSaver, whatHelps, type Question } from "./whatHelps";

/** So many need no way to an Era. Beside a filter there is no room for it. */
const fewRows = 30;
const allEras = Array.from({ length: erasToChoose }, (_, index) => index + 1);

interface ResearchProps extends TechnologiesAnswer {
  tabs: { label: string; tabs: Tab[] };
  /** False while something is on the way that the list needs. */
  isThere: boolean;
  factions: MajorFaction[];
  filters: Filters;
  ask: (kind: YieldKind) => Question;
  /** Undefined without a faction. */
  plan?: OpenPlan;
  openKey?: string;
  onOpen: (technology: Named) => void;
  /** The details of the open row. */
  opened: (rows: Technology[]) => ReactNode;
  /** What could not be loaded. */
  notice: ReactNode;
}

/** Everything that can be researched, Era by Era. */
export function Research(props: ResearchProps) {
  const { tabs, isThere, technologies, priceLists, eras, factions, filters, ask, plan, openKey, opened, notice, onOpen } = props;
  const { q, faction, question } = filters;
  const helps = question && nameOfYield(question.kind);
  const { adjust, go, place, params, filterBy } = useAddress();
  const onPhone = useMedia(phone);
  const [game] = useMyGame();
  // The table stands without them. They have the pictures of the units.
  const units = useExtra<UnitsAnswer>(isThere ? "/units" : undefined);
  // Every faction starts with other ones, so it counts for a chosen one only.
  const mine = faction && game.technologies;
  // What is left of the list moves, so the reader stays at the Era that is at the top now. On a phone the list starts far from the reader's
  // Era, and whoever has chosen a filter there goes on in that one.
  const myPlace = place || (game.era ? `#${placeOfEra(game.era)}` : "");
  const filter = (changes: AddressChanges) => {
    const isChosen = Object.entries(changes).some(([name, value]) => name !== "q" && value);
    filterBy(changes, placeOnTop() || (onPhone && isChosen ? myPlace : ""));
  };

  const result = findTechnologies(technologies, filters);
  const found = isThere ? result.found : [];
  const isHidden = found.length === 0 && findTechnologies(technologies, { q, field: "" }).found.length > 0;

  const isOpenEra = (era: number | undefined) => mine !== undefined && era !== undefined && era <= eraAt(mine, eras);
  const priceOf = (technology: Technology) =>
    isOpenEra(technology.era) ? priceAt(technology, mine!, priceLists) : technology.lowestPrice;
  const aboutPrices = mine
    ? "Price of your next technology in open Eras, lowest price in the others"
    : "Lowest price, at the start of the Era. It rises with each technology you research";
  const isNextPrice = ({ era }: Technology) => isOpenEra(era);
  const needs = { factions, faction, units, question, plan, priceOf, isNextPrice, aboutPrices, onOpen };
  const asked = sortingFrom(params.get("sort"));
  const onByEra = () => adjust({ sort: null }, "");
  // An address can ask for a column that is not there.
  const sorting = technologyColumns({ ...needs, onByEra }).some(({ id, sortValue }) => id === asked?.column && sortValue) ? asked : undefined;
  const columns = technologyColumns({ ...needs, onByEra: sorting && onByEra });
  const rows = sorted(found, columns, sorting);

  // What only makes something cheaper stands last.
  const savers = question ? rows.filter((technology) => isSaver(whatHelps(technology, question))) : [];
  const others = rows.filter((technology) => !savers.includes(technology));
  const ofFaction = technologies.filter((technology) => isFor(technology, faction));
  const next = plan && plan.total.technologies > 0 ? nextEra(plan.has, eras) : undefined;
  const shownEras = allEras.filter((era) => others.some((technology) => technology.era === era));
  const groups = shownEras.map((era): RowGroup<Technology> => {
    const some = others.filter((technology) => technology.era === era);
    const start = eras.find((one) => one.era === era);
    const ofEra = ofFaction.filter((technology) => technology.era === era);
    const usual = usualPrice(ofFaction, era);
    // Most of an Era have the same price.
    const oneOfThem = ofEra.find((technology) => technology.lowestPrice === usual);
    const brings = start && faction ? start.brings.filter((one) => isFor(one, faction)) : [];
    const addAll = plan && (() => plan.addAll(some.filter((technology) => isFor(technology, faction))));
    const extras = (brings.length > 0 || addAll) && (
      <EraExtras era={era} brings={brings}>
        {addAll && (
          <button className="link" aria-label={`Add all of Era ${era}`} onClick={addAll}>
            Add all to the plan
          </button>
        )}
      </EraExtras>
    );
    return {
      id: placeOfEra(era),
      rows: some,
      heading: (
        <EraHeading
          era={era}
          amount={some.length}
          start={start}
          nextPrice={isOpenEra(era) && oneOfThem ? priceAt(oneOfThem, mine!, priceLists) : undefined}
          missing={mine && start && start.technologies > mine ? start.technologies - mine : undefined}
          saysPrices={era === shownEras[0]}
          planned={plan && ofEra.filter(({ ref }) => plan.stepOf(ref)).length}
          // Whoever is in that Era already has nothing to wait for.
          short={next?.era === era && era > (game.era ?? 1) ? next.missing : undefined}
        >
          {!onPhone && extras}
        </EraHeading>
      ),
      // There the heading has room for one line only.
      under: onPhone && extras,
    };
  });
  const fromQuests = others.filter((technology) => !technology.era);
  if (fromQuests.length > 0) groups.push({ id: "from-quests", rows: fromQuests, heading: <GroupHeading title="From quests" /> });
  if (savers.length > 0) groups.push({ id: "saves", rows: savers, heading: <GroupHeading title={`${helps} savings`} /> });

  return (
    <ResearchFilters
      tabs={tabs}
      technologies={technologies}
      factions={factions}
      filters={filters}
      ask={ask}
      amount={isThere ? found.length : undefined}
      onChange={filter}
      whole={
        <>
          {/* On a phone the filters have it, and the page of the plan. */}
          {!faction && isThere && !onPhone && <ToPlan />}
          {!sorting && rows.length > fewRows && (onPhone ? <EraChoice eras={shownEras} /> : <ToEra eras={shownEras} />)}
          <TakeAlong name="technologies" table="Technologies" rows={() => takenRows(rows, { factions, plan })} />
        </>
      }
    >
      {notice}
      <SearchNotes
        result={result}
        inside={`for ${faction?.name}`}
        all="factions"
        onShowMore={() => go({ faction: null, own: null }, undefined, placeOnTop())}
      />
      <DataTable
        label="Technologies"
        // A sorted list has the way back in them.
        hideTitles={(onPhone && !sorting) || undefined}
        columns={columns}
        rows={rows}
        groups={!sorting && rows.length > 0 ? groups : undefined}
        rowKey={(technology) => technology.ref.key}
        hasKeys
        roomForKeys={1200}
        sorting={sorting}
        onSort={(sort) => adjust({ sort }, "")}
        openKey={openKey}
        opened={opened(rows)}
        empty={
          isThere ? (
            <NothingFound one="technology" question={q} onWithoutFilters={isHidden ? () => filter({ ...noFilters, q }) : undefined} />
          ) : (
            "Loading technologies"
          )
        }
      />
      {rows.length > 0 && (
        <Notes>
          <p>{aboutPrices}.</p>
        </Notes>
      )}
      {isThere && <HowResearchWorks />}
    </ResearchFilters>
  );
}

const ToEra = ({ eras }: { eras: number[] }) => (
  <nav aria-label="Eras" className={`${styles.eras} jumps`}>
    Go to Era
    {eras.map((era) => (
      <EraLink key={era} place={placeOfEra(era)} label={`Era ${era}`}>
        {era}
      </EraLink>
    ))}
  </nav>
);

/** Whoever has said which faction they play plans for it at once. */
function ToPlan() {
  const { filterBy } = useAddress();
  const [{ faction }] = useMyGame();
  if (!faction) {
    return (
      <button className="link" onClick={() => openPopup("my-game")}>
        Choose a faction to plan
      </button>
    );
  }
  return (
    <button className="link" onClick={() => thenToCount(() => filterBy({ faction: faction.key }))}>
      Plan for the {faction.name}
    </button>
  );
}
