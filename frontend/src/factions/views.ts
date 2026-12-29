import type { TabsProps } from "@/parts/Tabs";
import { upTo } from "@/parts/useMedia";

const major = { name: "Major factions", short: "Major", address: "/factions" };
const minor = { name: "Minor factions", short: "Minor", address: "/factions?view=minor" };
const treaties = { name: "Treaties", address: "/factions?view=treaties" };
const custom = { name: "Custom faction", short: "Custom", address: "/factions?view=custom" };

/** The lists of the page, in the order of their tabs. */
export const views = { major, minor, treaties, custom };

/** What each of them needs for its title line. */
export interface ViewProps {
  tabs: TabsProps;
}

/** Windows whose title line has no room for the search and the filters of these lists. */
export const narrow = upTo(1399);

/** The tabs of all four lists, with the one that is open. On the page of a faction none is. */
export const tabsAt = (view?: keyof typeof views, isNarrow = false): ViewProps["tabs"] => ({
  label: "Views of the factions",
  isAtEdge: !isNarrow,
  isUnderOnPhone: true,
  // The title beside them says the whole name.
  tabs: Object.values(views).map((one) => ({
    name: "short" in one ? one.short : one.name,
    address: one.address,
    current: view !== undefined && one === views[view],
  })),
});
