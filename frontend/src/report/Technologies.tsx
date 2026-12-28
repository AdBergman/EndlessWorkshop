import { useNavigate } from "react-router-dom";
import { useStep } from "@/app/useAddress";
import { Loading } from "@/game/Answer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { tryAgain, useExtra, useExtraOrFailure } from "@/game/load";
import { rulesOf, workOut } from "@/game/plan/plan";
import { technologies as amountOf } from "@/game/plan/planWords";
import type { DroppedTechnologiesAnswer, TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Opened } from "@/parts/Opened";
import { Choice, SearchBox, Toolbar } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { useLater } from "@/parts/useLater";
import { useOpenedAt } from "@/parts/useOpened";
import { ofGame } from "@/technologies/sharedPlan";
import { inWords, type EmpireName } from "./empires";
import { InThisGame } from "./InThisGame";
import { OfAllEmpires } from "./OfAllEmpires";
import { OfOneEmpire } from "./OfOneEmpire";
import { entriesOf, matches, rowsOf, type TechnologyRow, type Today } from "./researched";
import { inOrder, type TabProps } from "./tabs";
import styles from "./ReportPage.module.css";

const everybody = "all";

// What an open row says: most readers look at the list first.
const loadDetails = () => import("@/technologies/TechnologyDetails");

/** Who researched what, and on which turn. */
export function Technologies(props: TabProps) {
  const { answer, hasFailed } = useExtraOrFailure<TechnologiesAnswer>("/technologies");
  const { answer: dropped, hasFailed: isDroppedMissing } = useExtraOrFailure<DroppedTechnologiesAnswer>("/technologies/dropped");
  if (hasFailed || isDroppedMissing) return <Researched {...props} />;
  if (!answer || !dropped) return <Loading of="technologies" />;
  return <Researched {...props} know={{ ...answer, dropped }} />;
}

function Researched({ report, names, you, factions, know }: TabProps & { know?: Today & TechnologiesAnswer }) {
  const step = useStep();
  const { params, adjust } = step;
  const navigate = useNavigate();
  const onPhone = useMedia(phone);
  const opened = useOpenedAt(step, know?.technologies);
  const { shown } = opened;
  const later = useLater(loadDetails, know !== undefined);
  // What the buildings do that a technology opens. The details stand without it.
  const cities = useExtra<CitiesAnswer>(shown && "/cities");
  const units = useExtra<UnitsAnswer>(shown && "/units");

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
  const isYours = !one || one[0] === you;
  const faction = report.who.find(({ index }) => index === (one ? one[0] : you))?.factionKey;
  const asPlan = planned.toSorted((a, b) => a.turn - b.turn).map(({ key }) => key).join(" ");
  const { inPlan, fromStart } = know ? countedIn(asPlan, faction ?? "", { factions, ...know }) : { inPlan: planned.length, fromStart: 0 };
  const openAsPlan = () => navigate(`/tech?${new URLSearchParams({ ...(faction && { faction }), order: asPlan })}`);

  const about = (technology: Technology) => ({
    technology,
    cities,
    faction: factionOf((one ?? order.find(([index]) => index === you))?.[1]),
    // The table of all empires has the names only.
    said: one ? ("everything" as const) : ("name" as const),
  });
  const details = (
    <Opened kind="Technology" opened={opened} inPlaces={shown && later?.hasMore(about(shown)) ? 3 : 2}>
      {shown && later && (
        <later.TechnologyDetails
          {...about(shown)}
          technologies={know?.technologies ?? []}
          units={units}
          factions={factions}
          onOpen={({ key }) => opened.open(key)}
        >
          <InThisGame row={rows.find((row) => row.technology && isSame(row, shown.ref.key, shown.ref.name))} names={names} order={order} />
        </later.TechnologyDetails>
      )}
      {opened.gone && <p>This technology is not in today's game.</p>}
    </Opened>
  );
  const shared = { question, openKey: shown?.ref.key, opened: details, isKnown: know !== undefined, onOpen: opened.open };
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
          <SearchBox label="Names or a turn" example="Names, or a turn: 24" short="Name, turn" value={question} onChange={(q) => adjust({ q })} />
          <span role="status" className={styles.count}>
            {amountOf((found ?? foundRows).length)}
          </span>
          {/* A phone has no column for each empire. */}
          {!one && !onPhone && <span className={styles.count}>– means never</span>}
          {planned.length > 0 && (
            <span className={styles.asPlan}>
              <button onClick={openAsPlan}>
                Open {whichOnes(inPlan, planned.length, !one)} as a plan
              </button>
              <small>
                This puts {faction && `${isYours ? "your" : "their"} faction and `}these technologies into the address, which our server sees.
                {fromStart > 0 && ` ${isYours ? "You" : "They"} start with ${planned.length === 1 ? "it" : `${fromStart} of them`}.`}
              </small>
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
    </>
  );
}

/** How many the plan will count, and how many it will not because the faction starts with them. */
function countedIn(order: string, factionKey: string, know: Today & TechnologiesAnswer & { factions: MajorFaction[] }) {
  const { faction, technologies } = ofGame(order, factionKey, know);
  if (!faction) return { inPlan: technologies.length, fromStart: 0 };
  const { total, starting } = workOut(technologies, rulesOf(know, faction));
  return { inPlan: total.technologies, fromStart: starting.filter(({ ref }) => technologies.some(({ key }) => key === ref.key)).length };
}

/** "these 60", "58 of your 60". The plan shows some without counting them, and says why. */
function whichOnes(counted: number, all: number, areYours: boolean): string {
  if (all === 1) return areYours ? "yours" : "this one";
  return `${counted > 0 && counted < all ? `${counted} of ` : ""}${areYours ? "your" : "these"} ${all}`;
}

/** Factions have versions of their own of one technology. */
const isSame = ({ title, entries }: TechnologyRow, key: string, name: string) =>
  title === name || entries.some(({ technology }) => technology?.ref.key === key);
