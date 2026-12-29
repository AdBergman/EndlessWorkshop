import { addressOf } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { Helping } from "@/game/buildings/Helping";
import { linesOf, neighbourLinesOf, ranks } from "@/game/buildings/linesOf";
import { emblemOf } from "@/game/emblems";
import { GameText } from "@/game/GameText";
import type { Approval } from "@/game/types";
import { DataTable, type Column } from "@/parts/DataTable";
import { RowName } from "@/parts/RowName";
import { sorted } from "@/parts/sorted";
import { asDistrictEntry, findDistricts, findImprovements, inOrder, type Entry } from "../cityList";
import { improvementColumns, rowOf, sortingOf, type Row } from "../columns";
import { iconOfResource } from "../look";
import { findResources } from "../resourceList";
import type { ApprovalProps } from "./HowApprovalWorks";
import { Section } from "./Section";

/** What a City can build or use, or a faction whose traits do it. */
type Giver = Row & { trait?: Approval["fromFactions"][number] };

const helps = "approval";

/** Everything that gives Approval, by Era, with the columns of the improvements: what it gives besides stands back. */
export function Raises({ approval, answer, factions, player, plan, openKey, opened, onOpen }: ApprovalProps) {
  const { params, adjust } = useAddress();
  const { faction } = player;
  // A search and an Era of the other lists can still stand in the address. Here is everything.
  const filters = { q: "", faction, helps } as const;

  const columns = improvementColumns({ factions, player, helps, plan, onOpen }).map((column): Column<Giver> => {
    if (column.id === "name") {
      return {
        ...column,
        title: "From",
        sortValue: (row) => row.trait?.faction.name ?? column.sortValue?.(row),
        cell: (row) => {
          const { trait, booster } = row;
          if (trait) return <RowName name={trait.faction.name} icon={emblemOf(trait.faction)} note="Trait" link={{ to: addressOf(trait.faction) }} />;
          if (!booster) return column.cell(row);
          return <RowName name={booster.ref.name} icon={iconOfResource(booster)} note="Resource Booster" onOpen={() => onOpen(booster.ref)} />;
        },
      };
    }
    if (column.id === "gives") return { ...column, cell: (row) => (row.trait ? <TraitLines {...row.trait} /> : column.cell(row)) };
    return column;
  });
  const sorting = sortingOf(params.get("sort"), columns, filters);

  // Those that only a trait makes give some are in the row of the trait.
  const givesByItself = ({ building, district }: Entry) =>
    [...linesOf(building, player, helps), ...(district ? neighbourLinesOf(district, player, helps) : [])].some(({ rank }) => rank === ranks.gives);
  const buildings = [
    ...findImprovements(answer.improvements, filters, player).found,
    ...findDistricts(answer.districts, filters, player).found.map(asDistrictEntry),
  ].filter(givesByItself);
  const rows: Giver[] = [
    ...inOrder(buildings, filters, player).map(rowOf),
    ...findResources(answer.resources, filters).found.map((booster) => ({ key: booster.ref.key, booster })),
    ...approval.fromFactions
      .filter((one) => !faction || one.faction.key === faction.key)
      .map((trait) => ({ key: `${trait.faction.key} ${trait.trait.key}`, trait })),
  ];
  return (
    <Section id="raises" title="What raises it" amount={rows.length}>
      <DataTable
        label="What raises Approval"
        columns={columns}
        rows={sorted(rows, columns, sorting)}
        rowKey={({ key }) => key}
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={openKey}
        opened={opened}
        empty="Nothing that this faction can have."
      />
    </Section>
  );
}

const TraitLines = ({ lines }: Pick<Approval["fromFactions"][number], "lines">) =>
  lines.map(({ text }, index) => (
    <div key={index}>
      <Helping>
        <GameText text={text} />
      </Helping>
    </div>
  ));
