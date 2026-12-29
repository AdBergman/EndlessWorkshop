import type { Plan } from "@/game/plan/keptPlans";
import { useKept } from "@/parts/useKept";

/** The link to a plan as it was then: later changes need a new one. */
interface PlanLink {
  /** The number under which the server keeps it. */
  uuid: string;
  /** contentOf the plan. */
  opens: string;
}

/** The last ones are remembered, so that the same plan is not saved twice. */
const mostLinks = 50;

/** The links that were made or kept in this browser. */
export function useLinks() {
  const [links, keep] = useKept("links", readLinks);
  return {
    linkTo: (plan: Plan) => links.find(({ opens }) => opens === contentOf(plan))?.uuid,
    remember: (uuid: string, plan: Plan) =>
      keep((kept) => [{ uuid, opens: contentOf(plan) }, ...kept.filter((link) => link.uuid !== uuid)].slice(0, mostLinks)),
  };
}

/** What the server keeps of a plan. The same words for the same name, faction and order. */
const contentOf = ({ name, faction, technologies }: Plan) => JSON.stringify([name, faction.key, ...technologies.map(({ key }) => key)]);

/** What a link to it opens. With how many technologies known a plan begins stands in the address, so the server need not know it. */
export const linkedOf = (plan: Plan) => `${contentOf(plan)} ${plan.known ?? ""}`;

function readLinks(kept: unknown): PlanLink[] {
  return (Array.isArray(kept) ? kept : []).flatMap((one) => {
    const { uuid, opens } = (one ?? {}) as Partial<Record<keyof PlanLink, unknown>>;
    return typeof uuid === "string" && typeof opens === "string" ? { uuid, opens } : [];
  });
}

/** Says in the words of the server why it takes no more plans today. */
export class TooMany extends Error {}

/** Saves a plan on the server, and gives its number there. */
export async function save({ name, faction, technologies }: Plan): Promise<string> {
  const response = await fetch("/api/builds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // The server takes no longer name.
    body: JSON.stringify({ name: name.slice(0, 128), selectedFaction: faction.key, techIds: technologies.map(({ key }) => key) }),
  });
  const { uuid, detail } = (await response.json()) as { uuid?: string; detail?: string };
  if (response.status === 429 && detail) throw new TooMany(detail);
  if (!response.ok || !uuid) throw new Error(`The plan was not saved: ${response.status}`);
  return uuid;
}

export const addressOfShared = (uuid: string, { known }: Plan) => `${window.location.origin}/tech?share=${uuid}${known ? `&known=${known}` : ""}`;
