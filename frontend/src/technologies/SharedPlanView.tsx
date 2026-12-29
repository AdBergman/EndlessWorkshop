import { use, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useAddress } from "@/app/useAddress";
import type { CitiesAnswer } from "@/game/cityTypes";
import { load } from "@/game/load";
import { readAmount, useMyGame } from "@/game/myGame";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import type { Plan } from "@/game/plan/keptPlans";
import { beforeTheirEra, beginsLater, rulesOf, workOut, type WorkedOut } from "@/game/plan/plan";
import { goneInWords } from "@/game/plan/planWords";
import type { Plans } from "@/game/plan/usePlans";
import type { BuildAnswer, DroppedTechnologiesAnswer, TechnologiesAnswer } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { allOf } from "@/game/words";
import type { Tab } from "@/parts/Tabs";
import { useOpened } from "@/parts/useOpened";
import { useLinks } from "./links";
import { goToMyPlans } from "./MyPlans";
import { OpenedTable } from "./OpenedTable";
import { OpenedTechnology } from "./OpenedTechnology";
import { PlanFrame } from "./PlanFrame";
import { readList } from "./planLists";
import { PlanTable } from "./PlanTable";
import { forFaction, ofBuild, ofGame, type SharedPlan } from "./sharedPlan";
import styles from "./SharedPlanView.module.css";
import type { TechnologyDetailsProps } from "./TechnologyDetails";

interface SharedPlanViewProps {
  answer: TechnologiesAnswer;
  cities?: CitiesAnswer;
  factions: MajorFaction[];
  /** Those of the reader. Nothing changes them but the two buttons here. */
  plans: Plans;
  tabs: { label: string; tabs: Tab[] };
  /** What could not be loaded. */
  notice: ReactNode;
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
export function SharedPlanView({ shared, answer, cities, factions, plans, tabs, notice }: SharedPlanViewProps & { shared: SharedPlan }) {
  const { go, params } = useAddress();
  const list = readList(params);
  const [{ faction: mine }] = useMyGame();
  const { remember } = useLinks();
  const { keptName, faction, factionWord, technologies: planned, doubles, isPlayed, saved } = shared;
  const { technologies } = answer;
  const technologyOf = ({ key }: Named) => technologies.find(({ ref }) => ref.key === key);
  const plan = faction && workOut(planned, rulesOf(answer, faction, readAmount(params.get("known") ?? "")));
  const known = plan && beginsLater(plan) ? plan.known : undefined;
  const opened = useOpened(technologies);
  const onOpen = ({ key }: Named) => opened.open(key);
  const openKey = opened.shown?.ref.key;
  const details = (said: TechnologyDetailsProps["said"]) => (
    <OpenedTechnology opened={opened} technologies={technologies} cities={cities} factions={factions} faction={faction} said={said} />
  );

  const open = (kept: Plan | undefined) => {
    if (!kept) return;
    flushSync(() => go({ share: null, order: null, known: null, open: null, list: null, view: "plan", faction: kept.faction.key }));
    goToMyPlans();
  };
  const keep = (whose: Named) => {
    const kept = plans.add({ name: keptName, faction: whose, technologies: planned, known });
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
    open(plans.add({ name: keptName, faction: whose, technologies: taken, known }, said.filter(Boolean).join(" ")));
  };

  const heading = headingOf(shared);
  const isEmpty = planned.length === 0;
  const total = plan && (isPlayed ? { ...plan, total: { ...plan.total, short: undefined } } : plan);
  return (
    <PlanFrame
      title={heading}
      tabs={tabs}
      plan={total}
      list={list}
      factions={factions}
      actions={
        <>
          {faction && !isEmpty && (
            <button className="main-action" onClick={() => keep(faction)}>
              Keep it
            </button>
          )}
          {mine && mine.key !== faction?.key && !isEmpty && <button onClick={() => copyFor(mine)}>Copy for my faction</button>}
        </>
      }
      about={
        <>
          {saved && <span className="muted">Made on {saved.day}.</span>}
          {!faction && (
            <span>
              {factionWord ? `The game has no faction “${factionWord}” today` : "It does not say for which faction it is"}, so there are no prices.
            </span>
          )}
        </>
      }
      notes={
        (doubles.length > 0 || isPlayed) && (
          <>
            {doubles.length > 0 && <p>It holds this more than once: {names(doubles)}. Here it stands once.</p>}
            {plan && isPlayed && <Early plan={plan} />}
          </>
        )
      }
    >
      {notice}
      {total && list !== "order" ? (
        <OpenedTable list={list} plan={total} cities={cities} factions={factions} openKey={openKey} opened={details} onOpen={onOpen} />
      ) : total ? (
        <PlanTable name={heading} plan={total} factions={factions} openKey={openKey} opened={details} onOpen={onOpen} />
      ) : (
        <>
          {details(undefined)}
          <ol className={styles.names}>
            {planned.map((one) => {
              const technology = technologyOf(one);
              return <li key={one.key}>{technology ? <NameAndDot thing={technology} dot onOpen={onOpen} /> : goneInWords(one)}</li>;
            })}
          </ol>
        </>
      )}
    </PlanFrame>
  );
}

/** "Bright, for the Lantern Guild". That it is a shared one says the button beside it. */
function headingOf({ title, faction, factionWord, isPlayed }: SharedPlan): string {
  if (!faction) return factionWord ? `${title}, for “${factionWord}”` : title;
  return `${title}, ${isPlayed ? "as" : "for"} the ${faction.name}`;
}

/** "Matriarch's Glory came before Era 4." Why it did is not in the report. */
function Early({ plan }: { plan: WorkedOut }) {
  const byEra = Map.groupBy(beforeTheirEra(plan.steps, plan), ({ era }) => era);
  return [...byEra].map(([era, some]) => (
    <p key={era}>
      {allOf(some.map(({ technology }) => technology.name))} came before Era {era}.
    </p>
  ));
}

const names = (some: Named[]) => some.map(({ name }) => name).join(", ");
