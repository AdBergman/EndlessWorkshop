import { lazy, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer, Loading } from "@/game/Answer";
import { playerOf } from "@/game/buildings/forPlayer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { readEra } from "@/game/eras";
import { yieldsToChoose } from "@/game/helpsWith";
import { useAnswer, useExtra, useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { PlanStatus } from "@/game/plan/PlanStatus";
import { usePlans } from "@/game/plan/usePlans";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import type { InfoAnswer, YieldKind } from "@/game/types";
import { TitleLine } from "@/parts/TitleLine";
import { thenToCount } from "@/parts/thenToCount";
import { useLater } from "@/parts/useLater";
import { useOpened } from "@/parts/useOpened";
import { PlanMessage } from "./PlanMessage";
import { Research } from "./Research";
import { factionsOf, inPageOrder, needs, type Filters } from "./technologyList";
import styles from "./TechnologiesPage.module.css";
import type { Question } from "./whatHelps";

export default function TechnologiesPage() {
  return (
    <main className="page">
      <Answer of="technologies" title="Technologies">
        <Technologies />
      </Answer>
    </main>
  );
}

// Loaded when somebody opens the plan or a link to one: most come to look something up.
const PlanView = lazy(async () => ({ default: (await import("./PlanView")).PlanView }));
const SavedPlan = lazy(async () => ({ default: (await import("./SharedPlanView")).SavedPlan }));
const GamePlan = lazy(async () => ({ default: (await import("./SharedPlanView")).GamePlan }));

// What an open row says: most readers look at the list first.
const loadDetails = () => import("./OpenedTechnology");

const buildings = "/cities";
const nothingYet: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };

function Technologies() {
  const answer = useAnswer<TechnologiesAnswer>("/technologies");
  // What the buildings do that a technology opens. The page stands without it.
  const { answer: cities, hasFailed } = useExtraOrFailure<CitiesAnswer>(answer && buildings);
  const info = useExtra<InfoAnswer>("/info");
  const { params, addressWith, adjust, go } = useAddress();
  const [game] = useMyGame();
  const known = answer ?? nothingYet;
  const technologies = inPageOrder(known.technologies);
  const factions = factionsOf(technologies, info);

  const link = params.get("share");
  const order = params.get("order");
  const isShared = Boolean(link || order);
  // A shared plan is for a faction of its own. The two other views are then those of the reader.
  const chosen = isShared ? game.faction?.key : params.get("faction");
  const faction = factions.find(({ key }) => key === chosen);
  const isPlan = !isShared && params.get("view") === "plan";

  const player = playerOf(faction, cities?.districts ?? []);
  const ask = (kind: YieldKind): Question => ({ kind, player, cities });
  const helps = yieldsToChoose.find((kind) => kind === params.get("helps") && !faction?.noUseFor.includes(kind));
  const filters: Filters = {
    q: params.get("q") ?? "",
    field: params.get("field") ?? "",
    faction,
    isOwn: faction !== undefined && params.has("own"),
    era: readEra(params.get("era")),
    needs: needs.find(({ value }) => value === params.get("needs"))?.value,
    question: helps && ask(helps),
  };
  const plans = usePlans(known, faction);
  const plan = plans.open;
  const opened = useOpened(answer && technologies);
  const { shown } = opened;
  const Details = useLater(loadDetails, answer !== undefined)?.OpenedTechnology;
  const open = (technology: Named) => opened.open(technology.key);
  // Over the table of a plan an open row that is not in it would look planned.
  const isOnlyInResearch = shown !== undefined && !plan?.stepOf(shown.ref);
  const viewAt = (view: string | null) =>
    addressWith({
      view,
      list: null,
      ...(view === "plan" && isOnlyInResearch && { open: null }),
      ...(isShared && { share: null, order: null, known: null, open: null, faction: faction?.key }),
    });

  const tabs = {
    label: "Views of the technologies",
    tabs: [
      { name: "Research", address: viewAt(null), current: !isPlan && !isShared },
      { name: plan?.total.technologies ? `Plan (${plan.total.technologies})` : "Plan", address: viewAt("plan"), current: isPlan },
      ...(isShared ? [{ name: link ? "Shared plan" : "Played game", address: addressWith({}), current: true }] : []),
    ],
  };
  const notice = (
    <>
      <PlanMessage plans={plans} />
      {answer && (
        <Answer
          of="buildings"
          failed={(tryAgain) => (
            <p role="alert" className={styles.failed}>
              The effects of the buildings could not be loaded. {helps && "Only the technologies' own effects are searched. "}
              <button onClick={tryAgain}>Try again</button>
            </p>
          )}
        >
          <Buildings />
        </Answer>
      )}
    </>
  );
  const details = { opened, technologies, cities, factions, faction, plan };
  const shared = { answer: known, cities, factions, plans, tabs, notice };

  return (
    <>
      {isShared && !answer ? (
        <WithTitle title="A shared plan" tabs={tabs}>
          <Loading of="plan" />
        </WithTitle>
      ) : link ? (
        <Answer
          key={link}
          of="shared plan"
          // The server knows no such link, or it is none at all.
          failed={(_, { status }) =>
            status === 404 || status === 400 ? (
              <WithTitle title="A shared plan" tabs={tabs}>
                <p>
                  There is no plan with this link. <Link to={viewAt(null)}>Go to Research</Link>
                </p>
              </WithTitle>
            ) : undefined
          }
        >
          <SavedPlan uuid={link} {...shared} />
        </Answer>
      ) : order ? (
        <Answer key={order} of="plan">
          <GamePlan order={order} faction={params.get("faction") ?? ""} {...shared} />
        </Answer>
      ) : isPlan ? (
        <Answer of="plan">
          <PlanView
            plans={plans}
            cities={cities}
            factions={factions}
            tabs={tabs}
            notice={notice}
            onFaction={(key) => adjust({ faction: key, open: null })}
            onBegin={(key) => thenToCount(() => go({ faction: key, view: null, list: null, open: null }, undefined, ""))}
            openKey={shown?.ref.key}
            onOpen={open}
            opened={(said) => Details && <Details {...details} said={said} />}
          />
        </Answer>
      ) : (
        <Research
          {...known}
          technologies={technologies}
          tabs={tabs}
          // An answer without the buildings would be too short.
          isThere={answer !== undefined && !(helps && !cities && !hasFailed)}
          factions={factions}
          filters={filters}
          ask={ask}
          plan={plan}
          openKey={shown?.ref.key}
          onOpen={open}
          opened={(rows) =>
            Details && <Details {...details} said={shown && rows.includes(shown) ? "everything" : undefined} note="Outside the current filters" />
          }
          notice={notice}
        />
      )}
      <PlanStatus plans={plans} />
    </>
  );
}

function WithTitle({ title, tabs, children }: { title: string; tabs: ComponentProps<typeof TitleLine>["tabs"]; children: ReactNode }) {
  return (
    <>
      <TitleLine title={title} tabs={tabs} />
      <div className={styles.words}>{children}</div>
    </>
  );
}

/** Only tells the Answer around it when they could not be loaded. The page goes on without them. */
function Buildings() {
  useAnswer(buildings);
  return null;
}
