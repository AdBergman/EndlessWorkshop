import { use } from "react";
import { flushSync } from "react-dom";
import { useAddress } from "@/app/useAddress";
import type { CitiesAnswer } from "@/game/cityTypes";
import { load } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import type { Plan } from "@/game/plan/keptPlans";
import { beforeTheirEra, rulesOf, workOut, type WorkedOut } from "@/game/plan/plan";
import { goneInWords, totalInWords } from "@/game/plan/planWords";
import type { Plans } from "@/game/plan/usePlans";
import type { BuildAnswer, DroppedTechnologiesAnswer, TechnologiesAnswer } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { allOf } from "@/game/words";
import { Toolbar } from "@/parts/Toolbar";
import { usePanel } from "@/parts/usePanel";
import { useLinks } from "./links";
import { DownloadCsv } from "./DownloadCsv";
import { OpenedTable } from "./OpenedTable";
import { planChoice } from "./PlanHead";
import { readList } from "./planLists";
import { PlanTable } from "./PlanTable";
import { PlanTabs } from "./PlanTabs";
import { Discounts } from "./PlanView";
import { forFaction, ofBuild, ofGame, type SharedPlan } from "./sharedPlan";
import styles from "./SharedPlanView.module.css";
import { WithInspector } from "./WithInspector";

interface SharedPlanViewProps {
  answer: TechnologiesAnswer;
  cities?: CitiesAnswer;
  factions: MajorFaction[];
  /** Those of the reader. Nothing changes them but the two buttons here. */
  plans: Plans;
}

/** The plan behind a link. The answer for an unknown link goes to the Answer around it. */
export function SavedPlan({ uuid, ...rest }: SharedPlanViewProps & { uuid: string }) {
  const build = use(load<BuildAnswer>(`/builds/${encodeURIComponent(uuid)}`));
  return <SharedPlanView shared={ofBuild(build, rest.answer.technologies)} {...rest} />;
}

/** What a player has researched in a game, as its report has it. */
export function GamePlan({ order, faction, ...rest }: SharedPlanViewProps & { order: string; faction: string }) {
  const dropped = use(load<DroppedTechnologiesAnswer>("/technologies/dropped"));
  const { factions, answer } = rest;
  return <SharedPlanView shared={ofGame(order, faction, { factions, dropped, technologies: answer.technologies })} {...rest} />;
}

/** A plan from outside, to read. A reader can keep it, or take it over for the faction that he plays. */
export function SharedPlanView({ shared, answer, cities, factions, plans }: SharedPlanViewProps & { shared: SharedPlan }) {
  const { go, params } = useAddress();
  const list = readList(params);
  const [{ faction: mine }] = useMyGame();
  const { remember } = useLinks();
  const { title, keptName, faction, factionWord, technologies: planned, doubles, isPlayed, saved } = shared;
  const { technologies } = answer;
  const technologyOf = ({ key }: Named) => technologies.find(({ ref }) => ref.key === key);
  const plan = faction && workOut(planned, rulesOf(answer, faction));
  const inTable = plan ? plan.steps.map((step) => step.planned) : planned;
  const panel = usePanel(technologies, inTable.map(technologyOf).find((technology) => technology !== undefined));
  const onOpen = ({ key }: Named) => panel.open(key);
  const openKey = panel.shown?.ref.key;

  const open = (kept: Plan | undefined) => {
    if (!kept) return;
    flushSync(() => go({ share: null, order: null, open: null, list: null, view: "plan", faction: kept.faction.key }));
    document.querySelector<HTMLElement>(`#${planChoice} select`)?.focus();
  };
  const keep = (whose: Named) => {
    const kept = plans.add({ name: keptName, faction: whose, technologies: planned });
    // Whoever shares it again gives the same link.
    if (saved && kept && kept.name === keptName) remember(saved.uuid, kept);
    open(kept);
  };
  const copyFor = (whose: Named) => {
    const { technologies: taken, cannotHave, given } = forFaction(planned, whose, technologies);
    const isGone = ({ key }: Named) => !technologies.some(({ ref }) => ref.key === key);
    const notForIt = cannotHave.filter((one) => !isGone(one));
    const said = [
      cannotHave.length === 0 && "Nothing had to be left out.",
      notForIt.length > 0 && `Not for the ${whose.name}, so left out: ${names(notForIt)}.`,
      ...cannotHave.filter(isGone).map((one) => `${goneInWords(one)}.`),
      given.length > 0 && `You start with ${names(given)}.`,
    ];
    open(plans.add({ name: keptName, faction: whose, technologies: taken }, said.filter(Boolean).join(" ")));
  };

  return (
    <>
      <Toolbar>
        <h2 className={styles.title}>
          {[title, faction?.name ?? factionWord].filter(Boolean).join(" · ")}
        </h2>
        {faction && planned.length > 0 && (
          <button className="main-action" onClick={() => keep(faction)}>
            Keep it
          </button>
        )}
        {mine && mine.key !== faction?.key && planned.length > 0 && <button onClick={() => copyFor(mine)}>Copy for my faction</button>}
        {plan && <span className={styles.total}>{totalInWords(isPlayed ? { ...plan.total, short: undefined } : plan.total)}</span>}
        {plan && <DownloadCsv plan={plan} factions={factions} />}
      </Toolbar>
      <p className={styles.about}>
        {saved && <small>Made on {saved.day}.</small>}
        {doubles.length > 0 && <small>It holds this more than once: {names(doubles)}. Here it stands once.</small>}
        {!faction && (
          <small>
            {factionWord ? `The game has no faction “${factionWord}” today` : "It does not say for which faction it is"}, so there are no
            prices.
          </small>
        )}
        {plan && isPlayed && <Early plan={plan} />}
        {plan && <Discounts steps={plan.steps} />}
      </p>
      {plan && <PlanTabs plan={plan} list={list} />}
      <WithInspector panel={panel} technologies={technologies} cities={cities} factions={factions} faction={faction}>
        {plan && list !== "order" ? (
          <OpenedTable list={list} plan={plan} cities={cities} factions={factions} openKey={openKey} onOpen={onOpen} />
        ) : plan ? (
          <PlanTable name={title} plan={plan} factions={factions} openKey={openKey} onOpen={onOpen} />
        ) : (
          <ol className={styles.names}>
            {planned.map((one) => {
              const technology = technologyOf(one);
              return <li key={one.key}>{technology ? <NameAndDot thing={technology} dot onOpen={onOpen} /> : goneInWords(one)}</li>;
            })}
          </ol>
        )}
      </WithInspector>
    </>
  );
}

/** "Matriarch's Glory came before Era 4." Why it did is not in the report. */
function Early({ plan }: { plan: WorkedOut }) {
  const byEra = Map.groupBy(beforeTheirEra(plan.steps, plan), ({ era }) => era);
  return [...byEra].map(([era, some]) => (
    <small key={era}>
      {allOf(some.map(({ technology }) => technology.name))} came before Era {era}.
    </small>
  ));
}

const names = (some: Named[]) => some.map(({ name }) => name).join(", ");
