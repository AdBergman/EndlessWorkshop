import type { PageTabs } from "@/parts/TitleLine";

const major = { name: "Major factions", short: "Major", address: "/factions" };
const minor = { name: "Minor factions", short: "Minor", address: "/factions?view=minor" };
const treaties = { name: "Treaties", address: "/factions?view=treaties" };
const custom = { name: "Custom faction", short: "Custom", address: "/factions?view=custom" };

/** The lists of the page, in the order of their tabs. */
export const views = { major, minor, treaties, custom };

/** What each of them needs for its title line. */
export interface ViewProps {
  tabs: PageTabs;
}

/** Windows in which the names of the tabs leave no room for the filters of a custom faction. */
export const narrow = "(max-width: 1200px)";

/** The tabs of all four lists, with the one that is open. On the page of a faction none is. */
export const tabsAt = (view?: keyof typeof views, isNarrow = false): ViewProps["tabs"] => ({
  label: "Views of the factions",
  isUnderOnPhone: true,
  tabs: Object.values(views).map((one) => ({
    ...one,
    name: isNarrow && "short" in one ? one.short : one.name,
    current: view !== undefined && one === views[view],
  })),
});
