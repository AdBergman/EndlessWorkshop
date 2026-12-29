import { nameOfYield } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import type { Share, Vocation } from "@/game/types";
import { allOf, signed } from "@/game/words";

/** "−20% Food and Industry". */
export function sharesInWords(shares: Share[]): string {
  const percents = [...new Set(shares.map(({ percent }) => percent))];
  if (percents.length === 0) return "no change";
  return percents
    .map((percent) => `${signed(percent)}% ${allOf(shares.filter((share) => share.percent === percent).map(({ of }) => nameOfYield(of)))}`)
    .join(", ");
}

const exceptionIn = ({ exceptions }: Vocation, faction?: Named) => exceptions.find((one) => one.faction.key === faction?.key);

const givenIn = (vocation: Vocation, faction?: Named) => exceptionIn(vocation, faction)?.each ?? vocation.each;

export const approvalOf = (vocation: Vocation, faction?: Named) => givenIn(vocation, faction).find(({ of }) => of === "approval")?.amount ?? 0;

/** What moving somebody from one to the other changes: "+3 Approval and +2 Science, but −4 Food and −1 Dust". */
export function changeInWords(from: Vocation, to: Vocation, faction?: Named): string {
  const own = exceptionIn(from, faction)?.own;
  const amountIn = (vocation: Vocation, kind: string) => givenIn(vocation, faction).find(({ of }) => of === kind)?.amount ?? 0;
  const kinds = [...new Set(["approval" as const, ...[...givenIn(to, faction), ...givenIn(from, faction)].map(({ of }) => of)])];
  const changes = kinds.map((kind) => ({ kind, amount: amountIn(to, kind) - amountIn(from, kind) }));
  const forOwn = (amount: number) => (own ? ` (${signed(amount - own.approval)} for each ${own.people.name})` : "");
  const inWords = (some: typeof changes) =>
    allOf(some.map(({ kind, amount }) => `${signed(amount)} ${nameOfYield(kind)}${kind === "approval" ? forOwn(amount) : ""}`));
  const losses = changes.filter(({ amount }) => amount < 0);
  return `${inWords(changes.filter(({ amount }) => amount > 0))}${losses.length > 0 ? `, but ${inWords(losses)}` : ""}`;
}
