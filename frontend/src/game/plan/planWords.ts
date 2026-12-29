import type { Named } from "@/game/named";
import { totalOf, type Step, type Total, type Warning } from "./plan";
import type { OpenPlan } from "./usePlans";
import { science } from "./words";

export const technologies = (amount: number) => `${amount} ${amount === 1 ? "technology" : "technologies"}`;

/** "1,945 Science", or "at least 876 Science" while technologies are missing: those cost Science too. */
export const sumInWords = ({ science: sum, short }: Pick<Total, "science" | "short">) => `${short ? "at least " : ""}${science(sum)}`;

/** What a plan costs, and what is missing for that: "at least 876 Science, 6 more technologies needed for Era 2". */
export function totalInWords(total: Omit<Total, "technologies">): string {
  const { withoutPrice, short } = total;
  const parts = [
    sumInWords(total),
    withoutPrice > 0 && `${technologies(withoutPrice)} without a known price`,
    short && `${short.missing} more ${short.missing === 1 ? "technology" : "technologies"} needed for Era ${short.era}`,
  ];
  return parts.filter(Boolean).join(", ");
}

/** "1,945 Science, 254 less". */
export function changeInWords(before: Total, after: Total): string {
  const difference = after.science - before.science;
  if (difference === 0) return sumInWords(after);
  return `${sumInWords(after)}, ${Math.abs(difference).toLocaleString("en")} ${difference < 0 ? "less" : "more"}`;
}

/** Why the cheapest order costs more than the one before: in that one something came before what it needs. Empty when it costs no more. */
export function repairInWords(before: Step[], after: Step[]): string {
  const isPossible = before.every((step) => step.warnings.every((warning) => warning.kind !== "needs" || !warning.isLater));
  return isPossible || totalOf(after).science <= totalOf(before).science ? "" : ", and now nothing comes before what it needs";
}

/** "place 8 in your plan". Undefined when it is not in there. */
export function whereInPlan(plan: OpenPlan, technology: Named): string | undefined {
  if (plan.isStarting(technology)) return "you start with it";
  const step = plan.stepOf(technology);
  return step && (step.place ? `place ${step.place} in your plan` : "in your plan, but not counted");
}

/** An old plan can hold a word that we know nothing about. Then that is its name as well. */
export const goneInWords = ({ key, name }: Named) => (name === key ? `Not found: ${name}` : `No longer in the game: ${name}`);

export function warningInWords(warning: Warning, step: Step, factionName: string): string {
  switch (warning.kind) {
    case "gone":
      return goneInWords(step.planned);
    case "otherFaction":
      return `Not for the ${factionName}`;
    case "given":
      return "It probably counts for the next Era, but the game's data does not say so";
    case "exclusive":
      return `Exclusive with ${warning.other.name}, at place ${warning.place}: only one can be researched`;
    case "needs":
      return `Requires ${warning.other.name} first`;
    case "early":
      return `Era ${warning.era} unlocks at ${warning.opensAt}, here you have ${warning.has}`;
  }
}
