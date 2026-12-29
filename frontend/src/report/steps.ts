import type { Empire, Measure } from "./readReport";

/** What is different on a turn from the one before. */
export interface Step {
  turn: number;
  /** Only what has changed, and only where both turns say it. */
  by: Partial<Record<Measure, number>>;
}

const howMany = 5;

/** From the second turn on. A turn that the file leaves out has no step, and neither has the next one. */
function stepsOf({ turns }: Empire): Step[] {
  return turns.flatMap((now, index) => {
    const before = turns[index - 1];
    if (!before || before.turn === 0 || before.turn !== now.turn - 1) return [];
    const changes = (Object.keys(now) as (keyof typeof now)[]).flatMap((what) => {
      const [was, is] = [before[what], now[what]];
      return what === "turn" || was === null || is === null || Math.round(is - was) === 0 ? [] : [[what, is - was] as const];
    });
    return [{ turn: now.turn, by: Object.fromEntries(changes) }];
  });
}

/** The turns on which the score changed most, up or down, the largest step first. */
export const largestSteps = (empire: Empire): (Step & { score: number })[] =>
  stepsOf(empire)
    .flatMap(({ turn, by }) => (by.score === undefined ? [] : [{ turn, by, score: by.score }]))
    .sort((one, other) => Math.abs(other.score) - Math.abs(one.score))
    .slice(0, howMany);

/** The turns on which an empire had more Cities than before, and those with fewer. The file does not say how it came to that. */
export function citySteps(empire: Empire): { more: Step[]; fewer: Step[] } {
  const steps = stepsOf(empire);
  return { more: steps.filter(({ by }) => (by.cities ?? 0) > 0), fewer: steps.filter(({ by }) => (by.cities ?? 0) < 0) };
}
