import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { placeOfEra } from "@/game/eras";
import { useAnswer } from "@/game/load";
import type { Named } from "@/game/named";
import { DoneLine } from "@/game/plan/DoneLine";
import { usePlans } from "@/game/plan/usePlans";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import art from "@/parts/art/technologies.webp";
import smallArt from "@/parts/art/technologies-small.webp";
import { Banner } from "@/parts/Banner";
import { Inspector } from "@/parts/Inspector";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { usePanel } from "@/parts/usePanel";
import { PlanView } from "./PlanView";
import { Research } from "./Research";
import { factionsOf, findTechnologies, inPageOrder } from "./technologyList";
import { TechnologyInspector } from "./TechnologyInspector";

export default function TechnologiesPage() {
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Research" title="Technologies" art={art} smallArt={smallArt} low />
      <Answer of="technologies">
        <Technologies />
      </Answer>
    </main>
  );
}

const nothingYet: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };

function Technologies() {
  const answer = useAnswer<TechnologiesAnswer>("/technologies");
  const { params, place, addressWith, adjust } = useAddress();
  const known = answer ?? nothingYet;
  const technologies = inPageOrder(known.technologies);
  const factions = factionsOf(technologies);
  const faction = factions.find((one) => one.key === params.get("faction"));
  const filters = { q: params.get("q") ?? "", field: params.get("field") ?? "", faction };
  const result = findTechnologies(technologies, filters);
  const rows = result.found;

  const plans = usePlans(known, faction);
  const plan = plans.open;
  const isPlan = params.get("view") === "plan";
  const firstOfPlan = plan?.steps.find((step) => step.technology)?.technology;
  const ofPlace = rows.find((technology) => technology.era && `#${placeOfEra(technology.era)}` === place);
  const panel = usePanel(answer && technologies, isPlan ? firstOfPlan : (ofPlace ?? rows[0]));
  const { shown } = panel;
  const open = (technology: Named) => panel.open(technology.key);

  const layout = (table: ReactNode) => (
    <div className={`${styles.workspace} ${panel.isOpen ? styles.withPanel : ""}`}>
      {table}
      {panel.isOpen && (
        <Inspector
          label="Technology inspector"
          shownKey={shown?.ref.key ?? ""}
          covering={panel.covering}
          openButton={panel.openButton}
          onBack={panel.onBack}
          onClose={panel.onClose}
        >
          {shown && (
            <TechnologyInspector
              technology={shown}
              technologies={technologies}
              factions={factions}
              faction={faction}
              plan={plan}
              outsideFilters={!isPlan && !rows.includes(shown)}
              onOpen={open}
            />
          )}
          {panel.isGone && <p>This technology is not in the current game data.</p>}
        </Inspector>
      )}
    </div>
  );

  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="Views of the technologies"
          tabs={[
            { name: "Research", address: addressWith({ view: null }), current: !isPlan },
            {
              name: plan?.total.technologies ? `Plan (${plan.total.technologies})` : "Plan",
              address: addressWith({ view: "plan" }),
              current: isPlan,
            },
          ]}
        />
      </div>
      {isPlan ? (
        <PlanView
          plans={plans}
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
          isThere={answer !== undefined}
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
