import { contentsAddress } from "@/app/addresses";

const tabs = [
  { name: "Contents", address: contentsAddress() },
  { name: "Words", address: "/codex?view=words" },
  { name: "Abilities and statuses", short: "Abilities, statuses", address: "/codex?view=effects" },
  { name: "Winning", address: "/codex?view=winning" },
];

/** The parts of the Codex, for the title line. An entry has none of them: it has its list, and the way back. */
export const codexTabs = (current: "Contents" | "Words" | "Abilities and statuses" | "Winning") => ({
  label: "Parts of the Codex",
  tabs: tabs.map((tab) => ({ ...tab, current: tab.name === current })),
});
