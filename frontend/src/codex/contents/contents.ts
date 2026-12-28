import { contentsAddress } from "@/app/addresses";
import { sections } from "@/app/sections";
import type { ListKind } from "@/game/types";

/** A row of the contents. It leads to the list of its kinds, wherever that is, and the number is that of the rows there. */
export interface ContentsRow {
  name: string;
  /** What a phone says instead: it has two rows beside each other. */
  short?: string;
  address: string;
  /** The drawing of the icon, on a field of 24 by 24. */
  icon: string;
  /** Without them it is a page that is no list. */
  kinds?: ListKind[];
}

const iconOf = (section: string) => sections.find(({ name }) => name === section)?.icon ?? "";
const gem = "M6 4h12l4 6-10 11L2 10zM2 10h20M9 10l3 11 3-11";
const star = "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z";
const inCodex = (kind: ListKind) => contentsAddress({ kind });

export const contents: { name: string; rows: ContentsRow[] }[] = [
  {
    name: "Peoples",
    rows: [
      { name: "Factions", address: "/factions", icon: iconOf("Factions"), kinds: ["majorFaction"] },
      { name: "Minor factions", address: "/factions?view=minor", icon: "M12 4L2 20h20zM12 10l-4 10M12 10l4 10", kinds: ["minorFaction"] },
      {
        name: "Populations",
        address: inCodex("population"),
        icon: "M9 11a4 4 0 1 0-.1 0M2 20c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 7M18 14c3 .6 4 3 4 6",
        kinds: ["population"],
      },
      { name: "Traits", address: inCodex("trait"), icon: star, kinds: ["trait"] },
      { name: "Treaties", address: "/factions?view=treaties", icon: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", kinds: ["treaty"] },
      { name: "Notables", address: inCodex("notable"), icon: "M3 7l4 5 5-7 5 7 4-5-2 12H5z", kinds: ["notable"] },
    ],
  },
  {
    name: "War",
    rows: [
      { name: "Units", address: "/units", icon: iconOf("Units"), kinds: ["unit"] },
      { name: "Heroes", address: "/heroes", icon: iconOf("Heroes"), kinds: ["hero"] },
      { name: "Skills", address: "/heroes?view=skills", icon: iconOf("Technologies"), kinds: ["heroSkill"] },
      { name: "Equipment", address: "/heroes?view=equipment", icon: gem, kinds: ["equipment"] },
      { name: "Abilities", address: "/codex?view=effects&kind=ability", icon: "M13 2L5 14h6l-1 8 9-12h-7z", kinds: ["ability"] },
      { name: "Statuses", address: "/codex?view=effects&kind=status", icon: "M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z", kinds: ["status"] },
    ],
  },
  {
    name: "Realm",
    rows: [
      { name: "Technologies", address: "/tech", icon: iconOf("Technologies"), kinds: ["technology"] },
      { name: "Districts", address: "/cities?view=districts", icon: iconOf("Cities"), kinds: ["district"] },
      { name: "Improvements", address: "/cities", icon: "M4 21V10l8-6 8 6v11zM9 21v-6h6v6", kinds: ["improvement"] },
      { name: "Resources", address: "/cities?view=resources", icon: "M12 3l-8 9 8 9 8-9zM4 12h16", kinds: ["resource"] },
      {
        name: "Actions",
        address: inCodex("action"),
        icon: "M3 12h13M11 7l5 5-5 5M20 4v16",
        kinds: ["action", "constructionAction", "factionAction"],
      },
      {
        name: "Anomalies, terrains, wonders",
        short: "On the map",
        address: inCodex("pointOfInterest"),
        icon: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15",
        kinds: ["pointOfInterest", "terrain", "naturalWonder"],
      },
    ],
  },
  {
    name: "The game",
    rows: [
      { name: "Words", address: "/codex?view=words", icon: "M4 6h16M4 12h16M4 18h9", kinds: ["term"] },
      {
        name: "Ways to win",
        address: "/codex?view=winning",
        icon: "M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8M9 21c0-2 1-3 3-3s3 1 3 3",
      },
      { name: "Deeds", address: "/codex?view=winning#deeds", icon: "M12 15a6 6 0 1 0-.1 0M8.5 14L7 22l5-3 5 3-1.5-8", kinds: ["deed"] },
      {
        name: "Difficulty, speed",
        address: "/codex?view=winning#difficulty",
        icon: "M6 2h12M6 22h12M7 2c0 7 10 8 10 14v6M17 2c0 7-10 8-10 14v6",
      },
      { name: "Quests", address: "/quests", icon: iconOf("Quests"), kinds: ["quest"] },
      { name: "Events", address: "/quests?view=events", icon: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5", kinds: ["narrativeEvent"] },
    ],
  },
];

/** Nobody looks for these, but nothing is hidden. */
export const moreKinds: ListKind[] = [
  "councilorEffect",
  "partnerEffect",
  "publicOpinion",
  "costModifier",
  "eraEffect",
  "resourceDeposit",
  "unitClass",
  "battleSkill",
];

/** Where the list of a kind is, if the Codex does not have it. */
export const listElsewhere = (kind: ListKind): string | undefined => {
  const address = contents.flatMap(({ rows }) => rows).find(({ kinds }) => kinds?.includes(kind))?.address;
  return address?.startsWith(contentsAddress()) ? undefined : address;
};
