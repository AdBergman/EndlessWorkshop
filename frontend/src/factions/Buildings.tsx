import type { BuildingRow, MajorFactionAnswer } from "@/game/factionTypes";
import { buildingIcon } from "@/game/buildingIcons";
import { GrowingPrice } from "@/game/GrowingPrice";
import { LinesInRow } from "@/game/LinesInRow";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import { UnitsOnce } from "@/game/UnitsOnce";
import { numberInWords } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { RowName } from "@/parts/RowName";
import { useLinkTo } from "./useLinkTo";
import { Ways } from "./Ways";
import { othersInWords } from "./words";

interface BuildingsProps {
  faction: MajorFactionAnswer;
  /** How many other factions there are. */
  others: number;
}

/** What it can build: what nobody else has, and what others have too but come to in another way. */
export function Buildings({ faction, others }: BuildingsProps) {
  const linkTo = useLinkTo();
  const columns: Column<BuildingRow>[] = [
    {
      id: "name",
      title: "Building",
      wraps: 230,
      cell: ({ ref, forOthers }) => {
        const icon = buildingIcon(ref);
        return (
          <RowName
            name={ref.name}
            icon={icon ? { src: icon } : undefined}
            link={linkTo(ref)}
            note={forOthers && othersInWords(forOthers, others)}
          />
        );
      },
    },
    { id: "does", title: "What it does", wraps: 280, place: "text", cell: (building) => <WhatItDoes building={building} /> },
    { id: "price", title: "Price", wraps: 130, place: "top", cell: ({ costs }) => <GrowingPrice costs={costs} /> },
    { id: "ways", title: "How you get it", wraps: 200, place: "text", cell: (building) => <HowToGet building={building} faction={faction} /> },
  ];
  const { buildings, sharedBuildings } = faction;
  const groups = [
    { id: "own-buildings", title: `Only the ${faction.ref.name} have these`, rows: buildings },
    { id: "shared-buildings", title: "Others have these too", rows: sharedBuildings },
  ].filter(({ rows }) => rows.length > 0);
  return (
    <DataTable
      label="Buildings"
      columns={columns}
      rows={[...buildings, ...sharedBuildings]}
      groups={groups.length > 1 ? groups.map(({ id, title, rows }) => ({ id, rows, heading: <GroupHeading title={title} /> })) : undefined}
      rowKey={({ ref }) => ref.key}
      hasKeys
      empty={null}
    />
  );
}

function WhatItDoes({ building: { effects, givesUnits } }: { building: BuildingRow }) {
  if (effects.length + givesUnits.length === 0) return <NotKnown />;
  return (
    <>
      <LinesInRow effects={effects} />
      {givesUnits.map((units) => (
        <div key={units.unit.key}>
          Gives <UnitsOnce {...units} />
        </div>
      ))}
    </>
  );
}

/** By a technology of its own, by enough of its own people, or in any other way. */
function HowToGet({ building: { ref, sources }, faction: { technologies, populations, traits } }: { building: BuildingRow; faction: MajorFactionAnswer }) {
  const isOpenedBy = ({ opens }: { opens: { key: string }[] }) => opens.some(({ key }) => key === ref.key);
  const [technology] = technologies.filter(isOpenedBy);
  if (technology) {
    return (
      <>
        <ThingLink thing={technology.ref} />
        {technology.era !== undefined && `, Era\u00a0${technology.era}`}
      </>
    );
  }
  for (const people of populations) {
    const step = people.collection.find(isOpenedBy);
    if (step) return `With ${numberInWords(step.at)} ${people.ref.name}`;
  }
  return sources.length > 0 ? <Ways sources={sources} traits={traits} /> : "From the start";
}
