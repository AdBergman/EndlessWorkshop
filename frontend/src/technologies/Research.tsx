import type { ReactNode } from "react";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { nameOfYield } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { useExtra } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { SearchNotes } from "@/game/SearchNotes";
import { TakeAlong } from "@/game/TakeAlong";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import type { MajorFaction, YieldKind } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Notes } from "@/parts/HowItWorks";
import { sorted, sortingFrom } from "@/parts/sorted";
import { phone, useMedia } from "@/parts/useMedia";
import { technologyColumns } from "./columns";
import { Brings, EraHeading } from "./EraHeading";
import { EraChoice } from "./EraChoice";
import { EraLink } from "./EraLink";
import { placeOnTop } from "./eraPlace";
import { HowResearchWorks } from "./HowResearchWorks";
import styles from "./Research.module.css";
import { noFilters, ResearchFilters } from "./ResearchFilters";
import { takenRows } from "./taken";
import { findTechnologies, type Filters } from "./technologyList";
import { isSaver, whatHelps, type Question } from "./whatHelps";

/** So many need no way to an Era. Beside a filter there is no room for it. */
const fewRows = 30;
const allEras = Array.from({ length: erasToChoose }, (_, index) => index + 1);
const aboutPrices = "Lowest price, at the start of the Era. It rises with each technology you research";

interface ResearchProps extends Pick<TechnologiesAnswer, "technologies" | "eras"> {
  /** False while something is on the way that the list needs. */
  isThere: boolean;
  factions: MajorFaction[];
  filters: Filters;
  ask: (kind: YieldKind) => Question;
  openKey?: string;
  onOpen: (technology: Named) => void;
  /** The details of the open row. */
  opened: (rows: Technology[]) => ReactNode;
  /** What could not be loaded. */
  notice: ReactNode;
}

/** Everything that can be researched, Era by Era. */
export function Research(props: ResearchProps) {
  const { isThere, technologies, eras, factions, filters, ask, openKey, opened, notice, onOpen } = props;
  const { q, faction, question } = filters;
  const helps = question && nameOfYield(question.kind);
  const { adjust, go, place, params, filterBy } = useAddress();
  const onPhone = useMedia(phone);
  const [game] = useMyGame();
  // The table stands without them. They have the pictures of the units.
  const units = useExtra<UnitsAnswer>(isThere ? "/units" : undefined);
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

  const needs = { factions, faction, units, question, aboutPrices, onOpen };
  const asked = sortingFrom(params.get("sort"));
  const onByEra = () => adjust({ sort: null }, "");
  // An address can ask for a column that is not there.
  const sorting = technologyColumns({ ...needs, onByEra }).some(({ id, sortValue }) => id === asked?.column && sortValue) ? asked : undefined;
  const columns = technologyColumns({ ...needs, onByEra: sorting && onByEra });
  const rows = sorted(found, columns, sorting);

  // What only makes something cheaper stands last.
  const savers = question ? rows.filter((technology) => isSaver(whatHelps(technology, question))) : [];
  const others = rows.filter((technology) => !savers.includes(technology));
  const shownEras = allEras.filter((era) => others.some((technology) => technology.era === era));
  const groups = shownEras.map((era): RowGroup<Technology> => {
    const some = others.filter((technology) => technology.era === era);
    const start = eras.find((one) => one.era === era);
    const its = start && faction ? start.brings.filter((one) => isFor(one, faction)) : [];
    const brings = its.length > 0 && <Brings era={era} brings={its} />;
    return {
      id: placeOfEra(era),
      rows: some,
      heading: (
        <EraHeading
          era={era}
          amount={some.length}
          start={start}
          saysPrices={era === shownEras[0]}
        >
          {!onPhone && brings}
        </EraHeading>
      ),
      // There the heading has room for one line only.
      under: onPhone && brings,
    };
  });
  const fromQuests = others.filter((technology) => !technology.era);
  if (fromQuests.length > 0) groups.push({ id: "from-quests", rows: fromQuests, heading: <GroupHeading title="From quests" /> });
  if (savers.length > 0) groups.push({ id: "saves", rows: savers, heading: <GroupHeading title={`${helps} savings`} /> });

  return (
    <ResearchFilters
      technologies={technologies}
      factions={factions}
      filters={filters}
      ask={ask}
      amount={isThere ? found.length : undefined}
      onChange={filter}
      whole={
        <>
          {!sorting && rows.length > fewRows && (onPhone ? <EraChoice eras={shownEras} /> : <ToEra eras={shownEras} />)}
          <TakeAlong name="technologies" table="Technologies" rows={() => takenRows(rows, factions)} />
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
  <nav aria-label="Eras" className={styles.eras}>
    Go to Era
    {eras.map((era) => (
      <EraLink key={era} place={placeOfEra(era)} label={`Era ${era}`}>
        {era}
      </EraLink>
    ))}
  </nav>
);
