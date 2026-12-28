import { useState } from "react";
import type { Named } from "@/game/named";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import { useKept } from "@/parts/useKept";
import { newPlan, planOf, readPlans, type Plan } from "./keptPlans";
import { cheapestOrder, putBefore, rulesOf, sortedByEra, stepsOf, totalOf, whatToAdd, type Step } from "./plan";
import { changeInWords, repairInWords } from "./planWords";
import { science } from "./words";

/** What the last action has done, and the way back. */
interface Done {
  words: string;
  before?: Plan;
  /** Undefined: the plan is gone. */
  after?: Plan;
  canUndo: boolean;
  offersCheapest?: true;
}

export type Plans = ReturnType<typeof usePlans>;
export type OpenPlan = NonNullable<Plans["open"]>;

/** The plans in this browser, and the one that is open for the faction. Every change is kept at once. */
export function usePlans(answer: TechnologiesAnswer, faction: Named | undefined) {
  const [plans, keep] = useKept("plans", readPlans);
  const [done, setDone] = useState<Done>();

  /** It opens the next time too, and in the other tabs. */
  const choose = (chosen: Plan) => {
    keep((kept) => [...kept.filter(({ id }) => id === chosen.id), ...kept.filter(({ id }) => id !== chosen.id)]);
    setDone(undefined);
  };
  if (!faction) return { plans, choose };

  const rules = rulesOf(answer, faction);
  const plan = planOf(plans, faction) ?? newPlan(plans, faction);
  const steps = stepsOf(plan.technologies, rules);
  const total = totalOf(steps);

  /** Changes the plan on top of what another tab has made of it. Undefined removes it. */
  const change = (next: (before: Plan) => Plan | undefined, say: (after: Step[], before: Step[]) => string, offersCheapest?: true) => {
    let before: Plan | undefined;
    let after: Plan | undefined;
    keep((kept) => {
      before = kept.find((one) => one.id === plan.id && one.faction.key === faction.key) ?? planOf(kept, faction);
      after = next(before ?? newPlan(kept, faction));
      return [...(after ? [after] : []), ...kept.filter((one) => one !== before)];
    });
    const [stepsAfter, stepsBefore] = [after, before].map((one) => stepsOf(one?.technologies ?? [], rules));
    setDone({ words: say(stepsAfter, stepsBefore), before, after, canUndo: true, offersCheapest });
  };
  const reorder = (next: (technologies: Named[]) => Named[], say: Parameters<typeof change>[1], offersCheapest?: true) =>
    change((before) => ({ ...before, technologies: next(before.technologies) }), say, offersCheapest);

  const costs = (after: Step[], before: Step[]) => changeInWords(totalOf(before), totalOf(after));
  const find = (some: Step[], { key }: Named) => some.find(({ planned }) => planned.key === key);

  /** Nobody has changed the plan since then, here or in another tab. */
  const isStill = ({ before, after }: Done, plans: Plan[]) =>
    JSON.stringify(plans.find(({ id }) => id === (after ?? before)?.id)) === JSON.stringify(after);

  const isOfFaction = ({ before, after }: Done) => [undefined, faction.key].includes((after ?? before)?.faction.key);
  const last = done && isOfFaction(done) && isStill(done, plans) ? done : undefined;
  /** Without a change of the plan, so the way back stays. */
  const sayOnly = (words: string) => setDone({ canUndo: false, ...last, words, offersCheapest: undefined });

  return {
    plans,
    choose,
    open: {
      ...rules,
      plan,
      isKept: plans.includes(plan),
      steps,
      total,
      /** How many technologies a player has after it. */
      has: rules.starting.length + total.technologies,
      stepOf: (technology: Named) => find(steps, technology),
      isStarting: (technology: Named) => rules.starting.some(({ ref }) => ref.key === technology.key),

      /** Adds a technology or moves it: before another one, or to the end. */
      put: (technology: Named, beforeKey?: string) =>
        reorder(
          (planned) => putBefore(planned, technology, beforeKey),
          (after, before) => {
            const step = find(after, technology);
            const place = step?.place ? `place ${step.place} of ${totalOf(after).technologies}` : "in the plan, but not counted";
            // "Keystones is now place 3 of 12 · 2,199 Science, 14 less"
            return `${technology.name} is ${find(before, technology) ? "now " : ""}${place} · ${costs(after, before)}`;
          },
        ),
      remove: (technology: Named) =>
        reorder(
          (before) => before.filter(({ key }) => key !== technology.key),
          (after, before) => `${technology.name} is out of the plan · ${costs(after, before)}`,
        ),
      addAll: (group: Technology[]) => {
        const { added, leftOut } = whatToAdd(group, plan.technologies, rules);
        if (added.length + leftOut.length === 0) return sayOnly("All of them are in the plan already.");
        const pairs = leftOut.map(([one, other]) => `${one.name} or ${other.name}`).join(", ");
        reorder(
          (before) => added.reduce((planned, { ref }) => putBefore(planned, ref), before),
          (after) =>
            [
              `${added.length} added: ${science(totalOf(after).science)}.`,
              pairs && `Left out: ${pairs}, only one ${leftOut.length > 1 ? "of each " : ""}can be researched.`,
            ]
              .filter(Boolean)
              .join(" "),
          true,
        );
      },
      makeCheapest: () => {
        const isAlready = cheapestOrder(plan.technologies, rules).every(({ key }, index) => key === steps[index].planned.key);
        if (isAlready) return sayOnly("This is the cheapest order already.");
        reorder(
          (before) => cheapestOrder(before, rules),
          (after, before) => `Cheapest order: ${costs(after, before)}${repairInWords(before, after)}`,
        );
      },
      sortByEra: () =>
        reorder(
          (before) => sortedByEra(before, rules),
          (after, before) => `Sorted by Era: ${costs(after, before)}`,
        ),
      rename: (name: string) =>
        change(
          (before) => ({ ...before, name }),
          () => `The plan is now called ${name}`,
        ),
      delete: () =>
        change(
          () => undefined,
          () => `${plan.name} is deleted`,
        ),
      /** Another plan for the same faction. */
      start: () => {
        keep((kept) => [newPlan(kept, faction), ...kept]);
        setDone(undefined);
      },
    },
    /** It is said until the next action. */
    done: last,
    undo: () => {
      if (!done) return;
      const { before, after } = done;
      keep((kept) =>
        isStill(done, kept) ? [...(before ? [before] : []), ...kept.filter(({ id }) => id !== (after ?? before)?.id)] : kept,
      );
      const { science: sum } = totalOf(stepsOf(before?.technologies ?? [], rules));
      setDone({ words: `Undone · ${science(sum)}`, before: after ?? before, after: before, canUndo: false });
    },
    /** The way back stays, for the keyboard. */
    forget: () => sayOnly(""),
  };
}
