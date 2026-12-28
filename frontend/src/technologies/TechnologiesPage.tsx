import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer, Loading } from "@/game/Answer";
import { playerOf } from "@/game/buildings/forPlayer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { placeOfEra } from "@/game/eras";
import { yieldsToChoose } from "@/game/helpsWith";
import { useAnswer, useExtra, useExtraOrRetry } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { DoneLine } from "@/game/plan/DoneLine";
import { usePlans } from "@/game/plan/usePlans";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import type { InfoAnswer } from "@/game/types";
import art from "@/parts/art/technologies.webp";
import smallArt from "@/parts/art/technologies-small.webp";
import { Banner } from "@/parts/Banner";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { usePanel } from "@/parts/usePanel";
import { PlanView } from "./PlanView";
import { Research } from "./Research";
import { GamePlan, SavedPlan } from "./SharedPlanView";
import { factionsOf, findTechnologies, inPageOrder } from "./technologyList";
import { WithInspector } from "./WithInspector";
import own from "./TechnologiesPage.module.css";

export default function TechnologiesPage() {
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Research" title="Technologies" art={art} smallArt={smallArt} />
      <Answer of="technologies">
        <Technologies />
      </Answer>
    </main>
  );
}

const nothingYet: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };

function Technologies() {
  const answer = useAnswer<TechnologiesAnswer>("/technologies");
  // What the buildings do that a technology opens. The page stands without it.
  const { answer: cities, tryAgain } = useExtraOrRetry<CitiesAnswer>(answer && "/cities");
  const info = useExtra<InfoAnswer>("/info");
  const { params, place, addressWith, adjust } = useAddress();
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

  const helps = yieldsToChoose.find((kind) => kind === params.get("helps") && !faction?.noUseFor.includes(kind));
  const question = helps && { kind: helps, player: playerOf(faction, cities?.districts ?? []), cities };
  const filters = { q: params.get("q") ?? "", field: params.get("field") ?? "", faction, question };
  const result = findTechnologies(technologies, filters);
  const rows = result.found;
  const plans = usePlans(known, faction);
  const plan = plans.open;
  const firstOfPlan = plan?.steps.find((step) => step.technology)?.technology;
  const ofPlace = rows.find((technology) => technology.era && `#${placeOfEra(technology.era)}` === place);
  const panel = usePanel(answer && technologies, isPlan ? firstOfPlan : (ofPlace ?? rows[0]));
  const { shown } = panel;
  const open = (technology: Named) => panel.open(technology.key);
  const viewAt = (view: string | null) =>
    addressWith({ view, list: null, ...(isShared && { share: null, order: null, open: null, faction: faction?.key }) });

  const layout = (table: ReactNode) => (
    <WithInspector
      panel={panel}
      technologies={technologies}
      cities={cities}
      factions={factions}
      faction={faction}
      plan={plan}
      outsideFilters={!isPlan && shown && !rows.includes(shown)}
    >
      {table}
    </WithInspector>
  );
  const shared = { answer: known, cities, factions, plans };

  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="Views of the technologies"
          tabs={[
            { name: "Research", address: viewAt(null), current: !isPlan && !isShared },
            {
              name: plan?.total.technologies ? `Plan (${plan.total.technologies})` : "Plan",
              address: viewAt("plan"),
              current: isPlan,
            },
            ...(isShared ? [{ name: link ? "Shared plan" : "Your game", address: addressWith({}), current: true }] : []),
          ]}
        />
      </div>
      {tryAgain && (
        <p role="alert" className={own.failed}>
          What the buildings do could not be loaded. {helps && "Only the technologies' own lines are searched. "}
          <button onClick={tryAgain}>Try again</button>
        </p>
      )}
      {isShared && !answer ? (
        <Loading of="plan" />
      ) : link ? (
        <Answer
          key={link}
          of="shared plan"
          // The server knows no such link, or it is none at all.
          failed={(_, { status }) => (status === 404 || status === 400 ? <NoSuchPlan research={viewAt(null)} /> : undefined)}
        >
          <SavedPlan uuid={link} {...shared} />
        </Answer>
      ) : order ? (
        <Answer key={order} of="plan">
          <GamePlan order={order} faction={params.get("faction") ?? ""} {...shared} />
        </Answer>
      ) : isPlan ? (
        <PlanView
          plans={plans}
          cities={cities}
          factions={factions}
          onFaction={(key) => adjust({ faction: key, open: null })}
          openKey={shown?.ref.key}
          onOpen={open}
          layout={layout}
        />
      ) : (
        <Research
          {...known}
          technologies={technologies}
          // An answer without the buildings would be too short.
          isThere={answer !== undefined && !(helps && !cities && !tryAgain)}
          factions={factions}
          filters={filters}
          result={result}
          plan={plan}
          openKey={shown?.ref.key}
          onOpen={open}
          layout={layout}
        />
      )}
      <DoneLine plans={plans} />
    </div>
  );
}

function NoSuchPlan({ research }: { research: string }) {
  return (
    <p>
      There is no plan with this link. <Link to={research}>Go to Research</Link>
    </p>
  );
}
