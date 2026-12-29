import { useStep } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import { NotKnown } from "@/game/NotKnown";
import { numberInWords } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Opened } from "@/parts/Opened";
import { RowButton } from "@/parts/RowButton";
import { sorted, sortingFrom } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { Choice } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { useOpenedAt } from "@/parts/useOpened";
import type { City } from "./city";
import { CityDetails } from "./CityDetails";
import { approvalInWords, growthInWords, ofRoom, statesOf } from "./cityWords";
import { inWords, type EmpireName } from "./empires";
import { EmpireLabel } from "./EmpireLabel";
import { ReportFrame } from "./ReportFrame";
import { inOrder, type TabProps } from "./tabs";

type Row = City & { of: EmpireName; ref: { key: string; name: string } };

/** Every City as it was at the end of the game. */
export function Cities({ report, names, you, factions, frame }: TabProps) {
  const step = useStep();
  const { params, adjust, filterBy } = step;
  const onPhone = useMedia(phone);
  const cities = report.cities.map((city): Row => ({ ...city, of: names.get(city.empire)!, ref: { key: city.id, name: city.name ?? "City" } }));
  const opened = useOpenedAt(step, cities);
  const { shown } = opened;

  const empires = inOrder(names, you).filter(([index]) => cities.some(({ empire }) => empire === index));
  const whose = empires.find(([index]) => `${index}` === params.get("whose"));
  const isByEmpire = params.has("by");
  const sorting = sortingFrom(params.get("sort")) ?? { column: "industry", down: true };
  const sortBy = (sort: string) => adjust({ sort: sort === "-industry" ? null : sort });
  const rows = sorted(whose ? cities.filter(({ empire }) => empire === whose[0]) : cities, columns, sorting);
  const name: Column<Row> = {
    ...columns[0],
    cell: (city) => (
      <>
        <RowButton onClick={() => opened.open(city.id)}>{city.name ?? "Not known"}</RowButton>{" "}
        {statesOf(city).length > 0 && <small>{statesOf(city).join(", ")}</small>}
      </>
    ),
  };
  return (
    <ReportFrame
      {...frame}
      title={`${rows.length} ${rows.length === 1 ? "City" : "Cities"}`}
      step={step}
      filters={[
        {
          name: "whose",
          title: "Whose",
          options: empires.map(([index, one]) => ({ value: `${index}`, name: inWords(one), icon: <Emblem faction={one.faction} /> })),
          count: (value) => cities.filter(({ empire }) => `${empire}` === value).length,
        },
        { name: "by", title: "In groups", options: [{ value: "empire", name: "By empire" }] },
      ]}
      more={
        // The rows of a phone have no titles for the numbers in the opened row.
        onPhone && (
          <div role="group" aria-label="Order">
            <h2>Order</h2>
            <Choice
              label="Sorted by"
              options={columns.filter(({ id }) => id !== growth).map(({ id, title, numeric }) => ({ value: numeric ? `-${id}` : id, name: `By ${title}` }))}
              value={`${columns.find(({ id }) => id === sorting.column)?.numeric ? "-" : ""}${sorting.column}`}
              onChange={sortBy}
            />
          </div>
        )
      }
      onReset={() => filterBy({ whose: null, by: null })}
      whole={<TakeAlong name="cities" table={table} withoutKeys />}
    >
      <DataTable
        label={table}
        columns={[name, ...columns.slice(1).filter(({ place }) => place || !onPhone)]}
        rows={rows}
        groups={
          isByEmpire
            ? empires
                .map(([index, one]) => ({ index, one, some: rows.filter(({ empire }) => empire === index) }))
                .filter(({ some }) => some.length > 0)
                .map(({ index, one, some }) => ({
                  id: `cities-of-${index}`,
                  heading: <GroupHeading title={<EmpireLabel empire={one} />} amount={some.length} />,
                  rows: some,
                }))
            : undefined
        }
        rowKey={({ id }) => id}
        sorting={sorting}
        onSort={sortBy}
        openKey={shown?.id}
        opened={
          <Opened kind="City" opened={opened} inPlaces={2} hidesKey>
            {shown && <CityDetails city={shown} empire={shown.of} factions={factions} />}
          </Opened>
        }
        empty=""
      />
    </ReportFrame>
  );
}

const table = "Cities at the end";

const amount = (id: "industry" | "districts" | "territories" | "fortification", title: string): Column<Row> => ({
  id,
  title,
  numeric: true,
  sortValue: (city) => city[id],
  cell: ({ [id]: value }) => (value === null ? <NotKnown /> : numberInWords(Math.round(value))),
});

/** A phone has no room for it, so nobody sorts by it there. */
const growth = "growth";

const columns: Column<Row>[] = [
  { id: "city", title: "City", sortValue: ({ name }) => name, cell: ({ name }) => name },
  { id: "empire", title: "Empire", place: "top", sortValue: ({ of }) => inWords(of), cell: ({ of }) => <EmpireLabel empire={of} /> },
  {
    id: "population",
    title: "Population",
    numeric: true,
    place: "value",
    sortValue: ({ population }) => population,
    cell: (city) => ofRoom(city) ?? <NotKnown />,
  },
  {
    id: growth,
    title: "Growth",
    numeric: true,
    lowestFirst: true,
    leavesBelow: 900,
    sortValue: ({ growsIn }) => (growsIn === "never" ? Infinity : growsIn),
    cell: (city) => growthInWords(city, true) ?? <NotKnown />,
  },
  { ...amount("industry", "Industry"), place: "value" },
  {
    id: "approval",
    title: "Approval",
    numeric: true,
    place: "value",
    sortValue: ({ approval }) => approval,
    cell: (city) => approvalInWords(city) ?? <NotKnown />,
  },
  amount("districts", "Districts"),
  amount("territories", "Territories"),
  amount("fortification", "Fortification"),
];
