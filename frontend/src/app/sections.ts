import { placeOfEra } from "@/game/eras";
import { asFilters, type MyGame } from "@/game/myGame";
import { pages } from "./pages";
import { changed, type AddressChanges } from "./useAddress";

export interface Section {
  name: string;
  /** Until its own page is built, a section leads to the old page that knows most about it. */
  address: string;
  /** Loads the page's code, and its data if it is a new page. */
  prepare: () => Promise<unknown>;
  /** The drawing of the icon, on a field of 24 by 24. */
  icon: string;
  /** The filters its page opens with from the header, for a reader who has said what they play. */
  startFilters?: (game: MyGame) => AddressChanges;
  /** The place on its page that is then at the top, such as "#era-2". */
  startPlace?: (game: MyGame) => string;
}

const units: Section = {
  name: "Units",
  address: "/units",
  prepare: pages.units,
  icon: "M3 3l4 1 13 14-2 2L4 7zM14 20l6-6M21 3l-4 1-4 5m-4 4-6 5 3 3 5-6M4 14l6 6",
  startFilters: asFilters,
};

/** Where the site begins. */
export const firstSection = units;

export const sections: Section[] = [
  {
    name: "Factions",
    address: "/codex?category=factions",
    prepare: pages.codex,
    icon: "M5 22V3m0 1c6-5 8 5 15 0v11c-6 4-10-5-15 0",
  },
  units,
  {
    name: "Heroes",
    address: "/heroes",
    prepare: pages.heroes,
    icon: "M12 2l8 5-1 11-5 4v-9l4-3-6 1-6-1 4 3v9l-5-4L4 7zM12 2v6",
    startFilters: ({ faction }) => ({ faction: faction?.key }),
  },
  {
    name: "Technologies",
    address: "/tech",
    prepare: pages.tech,
    icon: "M2 12h20M12 2v20M5 5l14 14M5 19L19 5M12 4a8 8 0 1 0 .1 0",
    // Its Eras are places and not filters: what comes later stays in view.
    startFilters: ({ faction }) => ({ faction: faction?.key }),
    startPlace: ({ era }) => (era ? `#${placeOfEra(era)}` : ""),
  },
  {
    name: "Cities",
    address: "/cities",
    prepare: pages.cities,
    icon: "M3 21V9h4v4h3V5l2-3 2 3v8h3V9h4v12zM10 21v-4h4v4",
    startFilters: asFilters,
  },
  {
    name: "Quests",
    address: "/quests",
    prepare: pages.quests,
    icon: "M6 3h14v4h-3v12a2 2 0 0 1-2 2H4v-4h3V5a2 2 0 0 1 2-2M10 9h4m-4 4h3m-6 4h6v2a2 2 0 0 0 2 2",
  },
  {
    name: "Codex",
    address: "/codex",
    prepare: pages.codex,
    icon: "M12 6C9 4 5 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15",
  },
];

/** Pages beside the game data. In the footer, and in the menu of a phone. */
export const morePages = [
  { name: "Summary", address: "/summary", prepare: pages.summary },
  { name: "Mods", address: "/mods", prepare: pages.mods },
  { name: "Info", address: "/info", prepare: pages.info },
];

/** Where a section opens for a reader who has said what they play. */
export const openingOf = ({ address, startFilters, startPlace }: Section, game: MyGame) =>
  (startFilters ? changed(address, startFilters(game)) : address) + (startPlace?.(game) ?? "");

/** The section a reader is in. `/codex?category=factions` is Factions, any other category is the Codex. */
export function sectionAt({ pathname, search }: { pathname: string; search: string }): Section | undefined {
  const category = new URLSearchParams(search).get("category");
  return (
    sections.find((section) => section.address === `${pathname}?category=${category}`) ??
    sections.find((section) => pathname === section.address || pathname.startsWith(`${section.address}/`))
  );
}
