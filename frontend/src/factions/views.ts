import type { Tab } from "@/parts/Tabs";

const major = { name: "Major factions", address: "/factions" };
const minor = { name: "Minor factions", address: "/factions?view=minor" };
const treaties = { name: "Treaties", address: "/factions?view=treaties" };
const custom = { name: "Custom faction", short: "Custom", address: "/factions?view=custom" };

/** The lists of the page, in the order of their tabs. */
export const views = { major, minor, treaties, custom };

/** What each of them needs for its title line. */
export interface ViewProps {
  tabs: { label: string; tabs: Tab[] };
}

/** The tabs of all four lists, with the one that is open. On the page of a faction none is. */
export const tabsAt = (view?: keyof typeof views): ViewProps["tabs"] => ({
  label: "Views of the factions",
  tabs: Object.values(views).map((one) => ({ ...one, current: view !== undefined && one === views[view] })),
});
