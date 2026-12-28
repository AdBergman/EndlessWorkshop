import { Link } from "react-router-dom";
import type { FactionTrait, MajorFactionAnswer, TechnologyRow } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { NotKnown } from "@/game/NotKnown";
import type { Ref } from "@/game/types";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { NamesToo } from "./NamesToo";
import { useLinkTo } from "./useLinkTo";
import { Ways } from "./Ways";
import { fromScience, oneOfInWords, othersInWords, usualOf } from "./words";
import styles from "./Research.module.css";

interface ResearchProps {
  faction: MajorFactionAnswer;
  /** How many other factions there are. */
  others: number;
}

/** The technologies that only this faction has, by Era. */
export function Research({ faction: { technologies, traits }, others }: ResearchProps) {
  const linkTo = useLinkTo();
  const eraOf = ({ era = Infinity }: TechnologyRow) => era;
  const groups = [...new Set(technologies.map(eraOf))]
    .toSorted((a, b) => a - b)
    .map((era) => {
      const rows = technologies.filter((technology) => eraOf(technology) === era);
      return { era, rows, price: usualOf(rows.flatMap(({ lowestPrice }) => lowestPrice ?? [])) };
    });
  const usualPrices = new Map(groups.map(({ era, price }) => [era, price]));
  const columns: Column<TechnologyRow>[] = [
    {
      id: "name",
      title: "Technology",
      wraps: 250,
      className: styles.name,
      cell: (technology) => (
        <>
          <Link data-opens {...linkTo(technology.ref)}>
            {technology.ref.name}
          </Link>
          <Notes
            technology={technology}
            technologies={technologies}
            usualPrice={usualPrices.get(eraOf(technology))}
            traits={traits}
            others={others}
          />
        </>
      ),
    },
    { id: "gives", title: "What it does", wraps: 320, place: "text", cell: (technology) => <WhatItGives technology={technology} /> },
    {
      id: "opens",
      title: "What it opens",
      wraps: 220,
      place: "text",
      cell: ({ opens, opensToo }) => <NamesToo things={opens} names={opensToo} />,
    },
  ];
  return (
    <DataTable
      label="Research"
      columns={columns}
      rows={technologies}
      groups={groups.map(({ era, rows, price }) => ({
        id: era === Infinity ? "no-era" : `era-${era}`,
        rows,
        heading: <GroupHeading title={era === Infinity ? "No fixed Era" : `Era ${era}`} note={price !== undefined && fromScience(price)} />,
      }))}
      rowKey={({ ref }) => ref.key}
      hasKeys
      empty={null}
    />
  );
}

function WhatItGives({ technology: { effects, gives, opens, opensToo } }: { technology: TechnologyRow }) {
  return (
    <>
      {effects.length > 0 && <EffectLines effects={effects} />}
      {gives.map((gift, index) => (
        <p key={index}>
          <GiftName gift={gift} />
        </p>
      ))}
      {effects.length + gives.length + opens.length + opensToo.length === 0 && <NotKnown />}
    </>
  );
}

interface NotesProps extends Omit<ResearchProps, "faction"> {
  technology: TechnologyRow;
  /** All in the table. */
  technologies: TechnologyRow[];
  usualPrice?: number;
  traits: FactionTrait[];
}

/** Under its name: another price than the others of its Era, how else it comes, what goes before it, and who else has it. */
function Notes({ technology, technologies, usualPrice, traits, others }: NotesProps) {
  const { ref, era, lowestPrice, forOthers, requires, excludes, sources } = technology;
  const oneOf = oneOfInWords(technology, technologies);
  const names = (some: Ref[]) => some.map(({ name }) => name).join(", ");
  const isKnown = traits.some(({ gives }) => gives.some(({ key }) => key === ref.key));
  return (
    <>
      {lowestPrice !== undefined && lowestPrice !== usualPrice && <small>{fromScience(lowestPrice)}</small>}
      {isKnown && <small>You start with it</small>}
      {!isKnown && sources.length > 0 && (
        <small>
          {era !== undefined && "Also: "}
          <Ways sources={sources} traits={traits} />
          {oneOf && `: ${oneOf}`}
        </small>
      )}
      {requires.length > 0 && <small>Prerequisite: {names(requires)}</small>}
      {excludes.length > 0 && <small>Exclusive with {names(excludes)}</small>}
      {forOthers && <small>{othersInWords(forOthers, others)}</small>}
    </>
  );
}
