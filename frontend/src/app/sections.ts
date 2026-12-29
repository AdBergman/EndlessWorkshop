import { placeOfEra } from "@/game/eras";
import { asFilters, type MyGame } from "@/game/myGame";
import { pages } from "./pages";
import { changed, type AddressChanges } from "./useAddress";

export interface Section {
  name: string;
  address: string;
  /** Loads the page's code, and its data if it is a new page. */
  prepare: () => Promise<unknown>;
  /** The filters its page opens with from the header, for a reader who has said what they play. */
  startFilters?: (game: MyGame) => AddressChanges;
  /** It opens with the Era too, as a filter or for its amounts. The panel of My faction says so. */
  usesEra?: true;
  /** What its page shows of the minor factions together. Only for a page that has something of theirs beside that of the others. */
  ofMinorFactions?: AddressChanges;
  /** Where its page goes when a reader who is on it chooses another Era: "#era-2". It opens at its top all the same. */
  placeOfChoice?: (game: MyGame) => string;
}

const units: Section = {
  name: "Units",
  address: "/units",
  prepare: pages.units,
  startFilters: asFilters,
  usesEra: true,
  ofMinorFactions: { faction: "minor" },
};

const factions: Section = {
  name: "Factions",
  address: "/factions",
  prepare: pages.factions,
};

/** Where the site begins: with whom to play. */
export const firstSection = factions;

export const sections: Section[] = [
  factions,
  units,
  {
    name: "Heroes",
    address: "/heroes",
    prepare: pages.heroes,
    startFilters: ({ faction }) => ({ faction: faction?.key }),
  },
  {
    name: "Tech",
    address: "/tech",
    prepare: pages.tech,
    // Its Eras are places and not filters: what comes later stays in the list.
    startFilters: ({ faction }) => ({ faction: faction?.key }),
    placeOfChoice: ({ era }) => (era ? `#${placeOfEra(era)}` : ""),
  },
  {
    name: "Cities",
    address: "/cities",
    prepare: pages.cities,
    startFilters: asFilters,
    usesEra: true,
    // Only its first list has something of theirs.
    ofMinorFactions: { view: null, faction: "minor" },
  },
  {
    name: "Quests",
    address: "/quests",
    prepare: pages.quests,
    startFilters: ({ faction }) => ({ faction: faction?.key }),
    usesEra: true,
  },
  {
    name: "Codex",
    address: "/codex",
    prepare: pages.contents,
  },
  {
    name: "Summary",
    address: "/summary",
    prepare: pages.summary,
  },
  {
    name: "Mods",
    address: "/mods",
    prepare: pages.mods,
  },
  {
    name: "Info",
    address: "/info",
    prepare: pages.info,
  },
];

/** Where a section opens for a reader who has said what they play. */
export const openingOf = ({ address, startFilters }: Section, game: MyGame) => (startFilters ? changed(address, startFilters(game)) : address);

/** The section a reader is in. */
export const sectionAt = ({ pathname }: { pathname: string }): Section | undefined =>
  sections.find(({ address }) => pathname === address || pathname.startsWith(`${address}/`));
