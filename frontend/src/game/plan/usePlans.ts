import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import { useKept } from "@/parts/useKept";
import { isSameOrder, mostPlans, newPlan, planOf, readPlans, type NewPlan, type Plan } from "./keptPlans";
import { beginsLater, cheapestOrder, knownIn, putBefore, rulesOf, sortedByEra, stepsOf, totalOf, whatToAdd, workOut, type Step } from "./plan";
import { changeInWords, repairInWords, sumInWords } from "./planWords";
import { science } from "./words";

/** What the last action has done, and the way back. */
interface Done {
  words: string;
  before?: Plan;
  /** Undefined: the plan is gone. */
  after?: Plan;
  canUndo: boolean;
  /** For everybody, not only for a screen reader: the page shows nothing of it, or no second press takes it back. */
  isShown?: true;
  /** The key of a technology whose row went away with it. */
  gone?: string;
  /** It leads there, and is said there. */
  in?: "plan";
}

const idOf = ({ before, after }: Done) => (after ?? before)?.id;

/** Nobody has changed the plan since then, here or in another tab. */
const isStill = (done: Done, plans: Plan[]) => JSON.stringify(plans.find(({ id }) => id === idOf(done))) === JSON.stringify(done.after);

export type Plans = ReturnType<typeof usePlans>;
export type OpenPlan = NonNullable<Plans["open"]>;

type Say = (after: Step[], before: Step[]) => string;
type How = Pick<Done, "isShown" | "gone">;

/** For the reader who wants one more. */
export const noRoom = `There are ${mostPlans} plans. Delete one first.`;

/** The plans in this browser, and the one that is open for the faction. Every change is kept at once. */
export function usePlans(answer: TechnologiesAnswer, faction: Named | undefined) {
  const [plans, keep] = useKept("plans", readPlans);
  const [done, setDone] = useState<Done>();
  const [game] = useMyGame();
  const view = useAddress().params.get("view");
  const [lastView, setLastView] = useState(view);

  /** It opens the next time too, and in the other tabs. */
  const choose = (chosen: Plan) => {
    keep((kept) => [...kept.filter(({ id }) => id === chosen.id), ...kept.filter(({ id }) => id !== chosen.id)]);
    setDone(undefined);
  };

  const isOfFaction = ({ before, after }: Done) => [undefined, faction?.key].includes((after ?? before)?.faction.key);
  const last = done && isOfFaction(done) && isStill(done, plans) ? done : undefined;
  /** Without a change of the plan, so the way back stays. */
  const sayOnly = (words: string) => setDone({ canUndo: false, ...last, words, isShown: words ? true : undefined });

  // In another list it would be about something that nobody sees there.
  if (view !== lastView) {
    setLastView(view);
    if (last?.words && last.in !== view) sayOnly("");
  }

  /**
   * Adds a plan from somewhere else to those of the reader, and opens it. One with the same order is not added again.
   * @param more what else is to say about it
   * @return undefined when there is no room for it
   */
  const add = (one: NewPlan, more?: string): Plan | undefined => {
    let plan: Plan | undefined;
    let isNew = false;
    keep((kept) => {
      plan = kept.find((other) => isSameOrder(one, other));
      isNew = !plan && kept.length < mostPlans;
      if (isNew) plan = { ...newPlan(kept, one.faction, one.name), technologies: one.technologies, known: one.known };
      return plan ? [plan, ...kept.filter((other) => other !== plan)] : kept;
    });
    if (!plan) {
      sayOnly(noRoom);
      return undefined;
    }
    const words = isNew ? `${plan.name} added to your plans.` : `You have this plan already: ${plan.name}.`;
    // That there is a new one shows the page to which it leads.
    const isShown = more || !isNew ? true : undefined;
    setDone({ words: [words, more].filter(Boolean).join(" "), after: plan, canUndo: isNew, isShown, in: "plan" });
    return plan;
  };

  const always = {
    plans,
    choose,
    add,
    /** It is said until the next action. */
    done: last,
    /** The way back stays, for the keyboard. */
    forget: () => sayOnly(""),
  };
  if (!faction) return { ...always, open: undefined, undo: () => undefined };

  const plan = planOf(plans, faction) ?? newPlan(plans, faction);
  const rules = rulesOf(answer, faction, plan.known);
  const workedOut = workOut(plan.technologies, rules);
  const { steps } = workedOut;
  const stepsIn = (one: Plan | undefined) => (one ? stepsOf(one.technologies, rulesOf(answer, faction, one.known)) : []);

  /** Changes the plan on top of what another tab has made of it. Undefined removes it. */
  const change = (next: (before: Plan) => Plan | undefined, say: Say, how?: How) => {
    let before: Plan | undefined;
    let after: Plan | undefined;
    keep((kept) => {
      before = kept.find((one) => one.id === plan.id && one.faction.key === faction.key) ?? planOf(kept, faction);
      after = next(before ?? newPlan(kept, faction));
      return [...(after ? [after] : []), ...kept.filter((one) => one !== before)];
    });
    setDone({ words: say(stepsIn(after), stepsIn(before)), before, after, canUndo: true, ...how });
  };
  const reorder = (next: (technologies: Named[]) => Named[], say: Say, how?: How) =>
    change(
      (before) => ({
        ...before,
        technologies: next(before.technologies),
        // With its first technology a plan begins where the reader is.
        known: before.technologies.length > 0 ? before.known : knownIn(game, rules),
      }),
      say,
      how,
    );

  const costNow = (steps: Step[]) => `Plan: ${sumInWords(totalOf(steps))}`;
  const newCost = (after: Step[], before: Step[]) => `Plan: ${changeInWords(totalOf(before), totalOf(after))}`;
  const find = (some: Step[], { key }: Named) => some.find(({ planned }) => planned.key === key);

  return {
    ...always,
    open: {
      ...workedOut,
      plan,
      isKept: plans.includes(plan),
      stepOf: (technology: Named) => find(steps, technology),
      isStarting: (technology: Named) => rules.starting.some(({ ref }) => ref.key === technology.key),

      /** Adds a technology or moves it: before another one, or to the end. */
      put: (technology: Named, beforeKey?: string) =>
        reorder(
          (planned) => putBefore(planned, technology, beforeKey),
          (after, before) => {
            const place = find(after, technology)?.place;
            // "Keystones added at place 3. Plan: 2,199 Science"
            const what = find(before, technology) ? "moved" : "added";
            return `${technology.name} ${what}${place ? ` ${what === "moved" ? "to" : "at"} place ${place}` : ", but not counted"}. ${costNow(after)}`;
          },
        ),
      remove: (technology: Named) =>
        reorder(
          (before) => before.filter(({ key }) => key !== technology.key),
          (after) => `${technology.name} removed. ${costNow(after)}`,
          // Elsewhere its button adds it again.
          view === "plan" ? { isShown: true, gone: technology.key } : undefined,
        ),
      addAll: (group: Technology[]) => {
        const { added, leftOut } = whatToAdd(group, plan.technologies, rules);
        if (added.length + leftOut.length === 0) return sayOnly("All of them are in the plan already.");
        const pairs = leftOut.map(([one, other]) => `${one.name} or ${other.name}`).join(", ");
        reorder(
          (before) => added.reduce((planned, { ref }) => putBefore(planned, ref), before),
          (after) =>
            [
              `${added.length} added.`,
              pairs && `Left out: ${pairs}, only one ${leftOut.length > 1 ? "of each " : ""}can be researched.`,
              costNow(after),
            ]
              .filter(Boolean)
              .join(" "),
          { isShown: true },
        );
      },
      makeCheapest: () => {
        const isAlready = cheapestOrder(plan.technologies, rules).every(({ key }, index) => key === steps[index].planned.key);
        if (isAlready) return sayOnly("This is the cheapest order already.");
        reorder(
          (before) => cheapestOrder(before, rules),
          (after, before) => `Cheapest order. ${newCost(after, before)}${repairInWords(before, after)}`,
          { isShown: true },
        );
      },
      sortByEra: () =>
        reorder(
          (before) => sortedByEra(before, rules),
          (after, before) => `Sorted by Era. ${newCost(after, before)}`,
          { isShown: true },
        ),
      /** The plan is for a game in which so many technologies are known by now, the starting ones included. */
      beginWith: (amount: number) => {
        const known = beginsLater({ ...rules, known: amount }) ? amount : undefined;
        change(
          (before) => ({ ...before, known }),
          (after) => `Already researched: ${amount}. ${costNow(after)}`,
        );
      },
      rename: (name: string) =>
        change(
          (before) => ({ ...before, name }),
          () => `Plan renamed to ${name}`,
        ),
      delete: () =>
        change(
          () => undefined,
          () => `${plan.name} deleted`,
          { isShown: true },
        ),
      /** Another plan for the same faction. */
      start: () => {
        keep((kept) => [newPlan(kept, faction), ...kept]);
        setDone(undefined);
      },
    },
    undo: () => {
      if (!done) return;
      const { before, after } = done;
      keep((kept) =>
        isStill(done, kept) ? [...(before ? [before] : []), ...kept.filter(({ id }) => id !== idOf(done))] : kept,
      );
      setDone({ words: `Undone. ${costNow(stepsIn(before))}`, before: after ?? before, after: before, canUndo: false });
    },
  };
}
