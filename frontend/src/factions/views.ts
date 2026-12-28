const major = { name: "Major factions", address: "/factions" };
const minor = { name: "Minor factions", address: "/factions?view=minor" };
/** They still open in the old Codex. */
const treaties = { name: "Treaties", address: "/codex?category=diplomatictreaties" };

/** The lists of the page, in the order of their tabs. */
export const views = { major, minor, treaties };

/** From the page of a faction to the lists, that of its own kind first. */
export const waysFrom = {
  major: [{ ...major, name: "← All factions" }, minor, treaties],
  minor: [{ ...minor, name: "← All minor factions" }, major, treaties],
};
