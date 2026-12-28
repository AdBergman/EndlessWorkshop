import { useStep } from "@/app/useAddress";
import { NotKnown } from "@/game/NotKnown";
import { numberInWords } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Inspector } from "@/parts/Inspector";
import { sorted, sortingFrom } from "@/parts/sorted";
import page from "@/parts/TablePage.module.css";
import { Choice, Toolbar } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanelAt } from "@/parts/usePanel";
import type { City } from "./city";
import { CityInspector } from "./CityInspector";
import { approvalInWords, growthInWords, ofRoom, statesOf } from "./cityWords";
import { inWords, type EmpireName } from "./empires";
import { EmpireLabel } from "./EmpireLabel";
import { inOrder, type TabProps } from "./tabs";
import styles from "./ReportPage.module.css";

type Row = City & { of: EmpireName; ref: { key: string; name: string } };

/** Every City as it was at the end of the game. */
export function Cities({ report, names, you, factions }: TabProps) {
  const step = useStep();
  const { params, adjust } = step;
  const onPhone = useMedia(phone);
  const cities = report.cities.map((city): Row => ({ ...city, of: names.get(city.empire)!, ref: { key: city.id, name: city.name ?? "City" } }));
  const panel = usePanelAt(step, cities, false);
  const { shown } = panel;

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
        <button className={styles.opens} data-opens onClick={() => panel.open(city.id)}>
          {city.name ?? "Not known"}
        </button>
        {statesOf(city).length > 0 && <small className={styles.states}>{statesOf(city).join(" · ")}</small>}
      </>
    ),
  };
  return (
    <>
      <div className={styles.tab}>
        <Toolbar>
          <Choice
            label="Whose Cities"
            all="All empires"
            options={empires.map(([index, one]) => ({ value: `${index}`, name: inWords(one) }))}
            value={whose ? `${whose[0]}` : ""}
            onChange={(next) => adjust({ whose: next })}
          />
          <button aria-pressed={isByEmpire} onClick={() => adjust({ by: isByEmpire ? null : "empire" })}>
            By empire
          </button>
          {/* The rows of a phone have no titles for the numbers in their last line. */}
          {onPhone && (
            <Choice
              label="Sorted by"
              options={columns.filter(({ id }) => id !== growth).map(({ id, title, numeric }) => ({ value: numeric ? `-${id}` : id, name: `By ${title}` }))}
              value={`${columns.find(({ id }) => id === sorting.column)?.numeric ? "-" : ""}${sorting.column}`}
              onChange={sortBy}
            />
          )}
          <span role="status" className={styles.count}>
            {rows.length} {rows.length === 1 ? "City" : "Cities"}
          </span>
        </Toolbar>
      </div>
      <div className={`${page.workspace} ${panel.isOpen ? page.withPanel : ""}`}>
        <DataTable
          label="Cities at the end"
          columns={onPhone ? [name, ...columns.slice(1).filter(({ place }) => place), others] : [name, ...columns.slice(1)]}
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
          empty=""
        />
        <Inspector kind="City" panel={panel}>
          {shown && <CityInspector key={shown.id} city={shown} empire={shown.of} factions={factions} />}
        </Inspector>
      </div>
    </>
  );
}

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

/** The rest of the numbers, for a phone. */
const others: Column<Row> = {
  id: "others",
  title: "More",
  place: "text",
  cell: (city) =>
    ([["Districts", city.districts], ["Territories", city.territories], ["Fortification", city.fortification]] as const)
      // A space that does not break: the number stays with its word.
      .map(([title, value]) => `${title}\u00a0${value === null ? "not known" : numberInWords(Math.round(value))}`)
      .join(" · "),
};
