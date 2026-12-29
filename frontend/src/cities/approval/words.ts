import { amountAsText, nameOfYield, pictureOf } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import type { ApprovalAction, ForATime, Share, Text, Vocation } from "@/game/types";
import { anyOf, signed, turns } from "@/game/words";

/** One behind the other, with a comma between them. */
const listed = (texts: Text[]): Text => texts.flatMap((text, index) => (index > 0 ? [{ text: ", " }, ...text] : text));

/** "−20% Food, Industry", with the picture of each. */
export function sharesAsText(shares: Share[]): Text {
  const byPercent = [...Map.groupBy(shares, ({ percent }) => percent)];
  return listed(
    byPercent.map(([percent, some]) => [
      { text: `${signed(percent)}% ` },
      ...listed(some.map(({ of }) => [{ text: ` ${nameOfYield(of)}`, icon: pictureOf(of) }])),
    ]),
  );
}

/** "+5, +10 or +15 for 10 turns", or with its name behind the numbers where no column says that they are Approval. */
export const forATime = ({ amounts, turns: lasts }: ForATime, isNamed = false): Text => [
  { text: anyOf(amounts.map(signed)) },
  ...(isNamed ? [{ text: " " }, { text: ` ${nameOfYield("approval")}`, icon: pictureOf("approval") }] : []),
  { text: ` for ${turns(lasts)}` },
];

const exceptionIn = ({ exceptions }: Vocation, faction?: Named) => exceptions.find((one) => one.faction.key === faction?.key);

const givenIn = (vocation: Vocation, faction?: Named) => exceptionIn(vocation, faction)?.each ?? vocation.each;

export const approvalOf = (vocation: Vocation, faction?: Named) => givenIn(vocation, faction).find(({ of }) => of === "approval")?.amount ?? 0;

/** What moving somebody from one to the other changes: "+3 Approval, +2 Science, −4 Food, −1 Dust". */
export function changeAsText(from: Vocation, to: Vocation, faction?: Named): Text {
  const own = exceptionIn(from, faction)?.own;
  const amountIn = (vocation: Vocation, kind: string) => givenIn(vocation, faction).find(({ of }) => of === kind)?.amount ?? 0;
  const kinds = [...new Set(["approval" as const, ...[...givenIn(to, faction), ...givenIn(from, faction)].map(({ of }) => of)])];
  const changes = kinds.map((kind) => ({ kind, amount: amountIn(to, kind) - amountIn(from, kind) })).filter(({ amount }) => amount !== 0);
  const inOrder = [...changes.filter(({ amount }) => amount > 0), ...changes.filter(({ amount }) => amount < 0)];
  return listed(
    inOrder.map(({ kind, amount }) => [
      ...amountAsText(kind, amount),
      ...(own && kind === "approval" ? [{ text: ` (${signed(amount - own.approval)} for each ${own.people.name})` }] : []),
    ]),
  );
}

/** How long all that an action gives stays, where the action has no time of its own. */
export const turnsOfGains = ({ turns: own, gains }: ApprovalAction): number | undefined =>
  own === undefined && gains.every((gain) => gain.turns === gains[0].turns) ? gains[0].turns : undefined;

/** "One City" and "at least 10 turns": it lasts longer at a higher level. "10 turns" where only what follows has a time. */
export function limitsOfAction(action: ApprovalAction): string[] {
  const { inOneCity, turns: own } = action;
  const after = turnsOfGains(action);
  return [inOneCity && "One City", own !== undefined && `at least ${turns(own)}`, after !== undefined && turns(after)].filter((limit) => limit !== false);
}
