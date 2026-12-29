import { contentsAddress } from "@/app/addresses";
import { kindIcon, speedIcon } from "@/game/kindIcons";
import type { ListKind } from "@/game/types";

/** A row of the contents. It leads to the list of its kinds, wherever that is, and the number is that of the rows there. */
export interface ContentsRow {
  name: string;
  /** What a player finds there, where the name alone does not say it. */
  note?: string;
  address: string;
  icon: string;
  /** Without them it is a page that is no list. */
  kinds?: ListKind[];
}

const row = (name: string, kinds: ListKind[], more?: Partial<ContentsRow>): ContentsRow => ({
  name,
  address: contentsAddress({ kind: kinds[0] }),
  icon: kindIcon(kinds[0]),
  kinds,
  ...more,
});

export const contents: { name: string; rows: ContentsRow[] }[] = [
  {
    name: "Peoples",
    rows: [
      row("Factions", ["majorFaction"], { address: "/factions" }),
      row("Minor factions", ["minorFaction"], { address: "/factions?view=minor" }),
      row("Populations", ["population"]),
      row("Traits", ["trait"]),
      row("Treaties", ["treaty"], { address: "/factions?view=treaties" }),
      row("Notables", ["notable"], { note: "Candidates for the Council" }),
      row("Council effects", ["councilorEffect"], { note: "Effects of a Councilor" }),
      row("Companion effects", ["partnerEffect"], { note: "Effects of a Hero's companion" }),
      row("Public opinion", ["publicOpinion"], { note: "Reasons for good and bad relations" }),
    ],
  },
  {
    name: "War",
    rows: [
      row("Units", ["unit"], { address: "/units" }),
      row("Unit classes", ["unitClass"]),
      row("Heroes", ["hero"], { address: "/heroes" }),
      row("Skills", ["heroSkill"], { address: "/heroes?view=skills" }),
      row("Equipment", ["equipment"], { address: "/heroes?view=equipment" }),
      row("Abilities", ["ability"], { address: "/codex?view=effects&kind=ability" }),
      row("Active Skills", ["activeSkill"], { address: "/codex?view=effects&group=activeSkill", note: "Used in a battle, mostly by Heroes" }),
      row("Statuses", ["status"], { address: "/codex?view=effects&kind=status" }),
    ],
  },
  {
    name: "Realm",
    rows: [
      row("Technologies", ["technology"], { address: "/tech" }),
      row("Era effects", ["eraEffect"], { note: "Bonuses and Units of an Era" }),
      row("Districts", ["district"], { address: "/cities?view=districts" }),
      row("Improvements", ["improvement"], { address: "/cities" }),
      row("Resources", ["resource"], { address: "/cities?view=resources" }),
      row("Price changes", ["costModifier"], { note: "Discounts and surcharges" }),
      row("Actions", ["action", "constructionAction"]),
      row("Faction powers", ["factionAction"]),
      row("Anomalies", ["pointOfInterest"]),
      row("Terrains", ["terrain"]),
      row("Natural wonders", ["naturalWonder"]),
    ],
  },
  {
    name: "The game",
    rows: [
      row("Words", ["term"], { address: "/codex?view=words", note: "Glossary of the game" }),
      row("Victory", ["victoryPath"], { address: "/codex?view=winning" }),
      row("Deeds", ["deed"], { address: "/codex?view=winning#deeds", note: "Rewards for the first empire" }),
      {
        name: "Difficulty and speed",
        address: "/codex?view=winning#difficulty",
        icon: speedIcon,
      },
      row("Quests", ["quest"], { address: "/quests" }),
      row("Events", ["narrativeEvent"], { address: "/quests?view=events" }),
    ],
  },
];

const rows = contents.flatMap((group) => group.rows);

/** What has its list in the Codex, or a page of it. The resources stand with the Cities, and whoever reads about the realm looks for them here too. */
export const rowsHere = rows.filter(({ name, address }) => address.startsWith("/codex") || name === "Resources");

export const rowOf = (kind: ListKind) => rows.find(({ kinds }) => kinds?.includes(kind));

/** These stand with what they belong to. A battle skill of a Unit has an ability of the same name, and only that one says what it does. */
const withAnother: Partial<Record<ListKind, string>> = {
  battleSkill: "/codex?view=effects&kind=ability",
  extractor: "/cities?view=resources",
  heroSkillTree: "/heroes?view=skills",
  // They all do the same, and each belongs to a resource.
  resourceDeposit: "/cities?view=resources",
  victoryCondition: "/codex?view=winning",
};

/** Where the list of a kind is, if the contents have no table of it. */
export function listElsewhere(kind: ListKind): string | undefined {
  const row = rowOf(kind);
  if (!row) return withAnother[kind];
  return row.address === contentsAddress({ kind: row.kinds![0] }) ? undefined : row.address;
}
