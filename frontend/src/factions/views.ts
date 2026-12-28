const major = { name: "Major factions", address: "/factions" };
const minor = { name: "Minor factions", address: "/factions?view=minor" };
const treaties = { name: "Treaties", address: "/factions?view=treaties" };
const custom = { name: "Custom faction", short: "Custom", address: "/factions?view=custom" };

/** The lists of the page, in the order of their tabs. */
export const views = { major, minor, treaties, custom };

/** From the page of a faction to the lists, that of its own kind first. */
export const waysFrom = {
  major: [{ ...major, name: "← All factions" }, minor, treaties, custom],
  minor: [{ ...minor, name: "← All minor factions" }, major, treaties, custom],
};
