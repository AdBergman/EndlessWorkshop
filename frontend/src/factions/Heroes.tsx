import type { HeroRow, MajorFactionAnswer } from "@/game/factionTypes";
import { heroClassIcon } from "@/game/icons";
import { sourcesOf } from "@/game/sources";
import { DataTable, type Column } from "@/parts/DataTable";
import { RowName } from "@/parts/RowName";
import { useLinkTo } from "./useLinkTo";
import { Ways } from "./Ways";

export function Heroes({ faction: { ref: own, heroes } }: { faction: MajorFactionAnswer }) {
  const linkTo = useLinkTo();
  const columns: Column<HeroRow>[] = [
    {
      id: "name",
      title: "Hero",
      wraps: 230,
      cell: ({ ref, heroClass, faction }) => {
        const icon = heroClassIcon(heroClass);
        return (
          <RowName
            name={ref.name}
            icon={icon ? { src: icon } : undefined}
            link={linkTo(ref)}
            note={faction && faction.key !== own.key && `A Hero of the ${faction.name}`}
          />
        );
      },
    },
    { id: "class", title: "Class", place: "top", cell: ({ heroClass }) => heroClass },
    { id: "battle", title: "In battle", place: "value", cell: ({ unitClass }) => unitClass.name },
    {
      id: "health",
      title: "Health",
      hint: "At level 1, without equipment",
      numeric: true,
      place: "value",
      cell: ({ health }) => health,
    },
    { id: "ways", title: "How you get them", wraps: 260, place: "text", cell: (hero) => <Ways sources={sourcesOf(hero)} /> },
  ];
  return <DataTable label="Heroes" columns={columns} rows={heroes} rowKey={({ ref }) => ref.key} hasKeys empty={null} />;
}
