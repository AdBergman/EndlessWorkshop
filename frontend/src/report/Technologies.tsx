import { useNavigate } from "react-router-dom";
import { useStep } from "@/app/useAddress";
import { Loading } from "@/game/Answer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { tryAgain, useExtra, useExtraOrFailure } from "@/game/load";
import { technologies as amountOf } from "@/game/plan/planWords";
import type { DroppedTechnologiesAnswer, TechnologiesAnswer } from "@/game/technologyTypes";
import { Inspector } from "@/parts/Inspector";
import page from "@/parts/TablePage.module.css";
import { Choice, SearchBox, Toolbar } from "@/parts/Toolbar";
import { usePanelAt } from "@/parts/usePanel";
import { TechnologyInspector } from "@/technologies/TechnologyInspector";
import { inWords, type EmpireName } from "./empires";
import { InThisGame } from "./InThisGame";
import { OfAllEmpires } from "./OfAllEmpires";
import { OfOneEmpire } from "./OfOneEmpire";
import { entriesOf, matches, rowsOf, type TechnologyRow, type Today } from "./researched";
import { inOrder, type TabProps } from "./tabs";
import styles from "./ReportPage.module.css";

const everybody = "all";

/** Who researched what, and on which turn. */
export function Technologies(props: TabProps) {
  const { answer, hasFailed } = useExtraOrFailure<TechnologiesAnswer>("/technologies");
  const { answer: dropped, hasFailed: isDroppedMissing } = useExtraOrFailure<DroppedTechnologiesAnswer>("/technologies/dropped");
  if (hasFailed || isDroppedMissing) return <Researched {...props} />;
  if (!answer || !dropped) return <Loading of="technologies" />;
  return <Researched {...props} know={{ technologies: answer.technologies, dropped }} />;
}

function Researched({ report, names, you, factions, know }: TabProps & { know?: Today }) {
  const step = useStep();
  const { params, adjust } = step;
  const navigate = useNavigate();
  const panel = usePanelAt(step, know?.technologies, false);
  const { shown } = panel;
  // What the buildings do that a technology opens. The panel stands without it.
  const cities = useExtra<CitiesAnswer>(shown && "/cities");

  const question = params.get("q") ?? "";
  const entries = entriesOf(report.researched, names, know);
  const rows = rowsOf(entries, you);
  const hasEntries = (index: number) => entries.some(({ empire }) => empire === index);
  const order = inOrder(names, you).filter(([index]) => hasEntries(index));
  const unknown = inOrder(names, you).filter(([index]) => !hasEntries(index));
  const whose = params.get("whose") ?? (hasEntries(you) ? `${you}` : everybody);
  const one = order.find(([index]) => `${index}` === whose);
  const factionOf = (name: EmpireName | undefined) => factions.find(({ key }) => key === name?.faction?.key);

  const found = one && entries.filter((entry) => entry.empire === one[0] && matches(question)(entry));
  const foundRows = rows.filter(({ entries: same }) => same.some(matches(question)));
  const planned = found ?? foundRows.flatMap(({ entries: same }) => same.filter(({ empire }) => empire === you));
  const openAsPlan = () => {
    const faction = report.empires.find(({ index }) => index === (one ? one[0] : you))?.factionKey;
    const keys = planned.toSorted((a, b) => a.turn - b.turn).map(({ key }) => key);
    navigate(`/tech?${new URLSearchParams({ ...(faction && { faction }), order: keys.join(" ") })}`);
  };

  const shared = { question, openKey: shown?.ref.key, isKnown: know !== undefined, onOpen: panel.open };
  return (
    <>
      <div className={styles.tab}>
        <Toolbar>
          <Choice
            label="Whose technologies"
            options={[...order.map(([index, name]) => ({ value: `${index}`, name: inWords(name) })), { value: everybody, name: "All empires" }]}
            value={one ? whose : everybody}
            onChange={(next) => adjust({ whose: next, sort: null })}
          />
          <SearchBox label="Names or a turn" example="Names, or a turn: 24" short="Name or turn" value={question} onChange={(q) => adjust({ q })} />
          <span role="status" className={styles.count}>
            {amountOf((found ?? foundRows).length)}
          </span>
          {planned.length > 0 && (
            <span className={styles.asPlan}>
              <button onClick={openAsPlan}>
                Open {one ? (planned.length === 1 ? "this one" : `these ${planned.length}`) : planned.length === 1 ? "yours" : `your ${planned.length}`} as a plan
              </button>
              <small>This puts the technologies into the address, not the rest of the report.</small>
            </span>
          )}
        </Toolbar>
      </div>
      {!know && (
        <p role="alert" className={styles.failed}>
          Our names, and what the technologies open, could not be loaded. <button onClick={tryAgain}>Try again</button>
        </p>
      )}
      {unknown.length > 0 && (
        <p className={styles.failed}>The report does not say what they researched: {unknown.map(([, name]) => inWords(name)).join(", ")}.</p>
      )}
      <div className={`${page.workspace} ${panel.isOpen ? page.withPanel : ""}`}>
        {found ? (
          <OfOneEmpire
            key={whose}
            {...shared}
            entries={found}
            empire={report.empires.find(({ index }) => index === one[0])}
            faction={factionOf(one[1])}
          />
        ) : (
          <OfAllEmpires
            {...shared}
            rows={foundRows}
            empires={order}
            you={you}
            sort={params.get("sort")}
            onSort={(sort) => adjust({ sort: sort === "first" ? null : sort })}
          />
        )}
        <Inspector kind="Technology" panel={panel}>
          {shown && (
            <TechnologyInspector
              technology={shown}
              technologies={know?.technologies ?? []}
              cities={cities}
              factions={factions}
              faction={factionOf((one ?? order.find(([index]) => index === you))?.[1])}
              outsideFilters={false}
              onOpen={({ key }) => panel.open(key)}
            >
              <InThisGame row={rows.find((row) => row.technology && isSame(row, shown.ref.key, shown.ref.name))} names={names} order={order} />
            </TechnologyInspector>
          )}
          {panel.gone && <p>This technology is not in today's game.</p>}
        </Inspector>
      </div>
    </>
  );
}

/** Factions have versions of their own of one technology. */
const isSame = ({ title, entries }: TechnologyRow, key: string, name: string) =>
  title === name || entries.some(({ technology }) => technology?.ref.key === key);
