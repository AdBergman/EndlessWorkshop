import { contentsAddress } from "@/app/addresses";
import { kindIcon, speedIcon } from "@/game/kindIcons";
import type { ListKind } from "@/game/types";

/** A row of the contents. It leads to the list of its kinds, wherever that is, and the number is that of the rows there. */
export interface ContentsRow {
  name: string;
  /** What a player finds there. */
  note: string;
  address: string;
  icon: string;
  /** Without them it is a page that is no list. */
  kinds?: ListKind[];
}

const row = (name: string, note: string, kinds: ListKind[], address = contentsAddress({ kind: kinds[0] })): ContentsRow => ({
  name,
  note,
  address,
  icon: kindIcon(kinds[0]),
  kinds,
});

export const contents: { name: string; rows: ContentsRow[] }[] = [
  {
    name: "Peoples",
    rows: [
      row("Factions", "Those that you can play", ["majorFaction"], "/factions"),
      row("Minor factions", "Whose Villages you can win over", ["minorFaction"], "/factions?view=minor"),
      row("Populations", "Who lives in your Cities", ["population"]),
      row("Traits", "What a faction or a Hero is like", ["trait"]),
      row("Treaties", "What two empires can agree on", ["treaty"], "/factions?view=treaties"),
      row("Notables", "Who can sit in your Council", ["notable"]),
      row("Council effects", "What each of them gives there", ["councilorEffect"]),
      row("Companion effects", "What one gives beside a Hero", ["partnerEffect"]),
      row("Public opinion", "Why empires like you or not", ["publicOpinion"]),
    ],
  },
  {
    name: "War",
    rows: [
      row("Units", "Their numbers and upgrades", ["unit"], "/units"),
      row("Unit classes", "What all Units of a class can do", ["unitClass"]),
      row("Heroes", "Who they are and how to get them", ["hero"], "/heroes"),
      row("Skills", "What a Hero can learn", ["heroSkill"], "/heroes?view=skills"),
      row("Equipment", "What a Hero can wear", ["equipment"], "/heroes?view=equipment"),
      row("Abilities", "What Units and Heroes can do", ["ability"], "/codex?view=effects&kind=ability"),
      row("Statuses", "What an ability or an event leaves", ["status"], "/codex?view=effects&kind=status"),
      row("Battle skills", "Special attacks of a few Units", ["battleSkill"]),
    ],
  },
  {
    name: "Realm",
    rows: [
      row("Technologies", "What to research in which Era", ["technology"], "/tech"),
      row("Era effects", "What comes with a new Era", ["eraEffect"]),
      row("Districts", "What you build on the map", ["district"], "/cities?view=districts"),
      row("Improvements", "What you build in a City", ["improvement"], "/cities"),
      row("Resources", "Luxuries, and what Units need", ["resource"], "/cities?view=resources"),
      row("Resource deposits", "Where they lie on the map", ["resourceDeposit"]),
      row("Price changes", "What makes something cost less", ["costModifier"]),
      row("Actions", "What you can order", ["action", "constructionAction", "factionAction"]),
      row("Anomalies, terrains, wonders", "What lies on the map", ["pointOfInterest", "terrain", "naturalWonder"]),
    ],
  },
  {
    name: "The game",
    rows: [
      row("Words", "What the game means by them", ["term"], "/codex?view=words"),
      row("Ways to win", "The paths and the other ways", ["victoryPath"], "/codex?view=winning"),
      row("Deeds", "For the first empire that does it", ["deed"], "/codex?view=winning#deeds"),
      {
        name: "Difficulty and speed",
        note: "What you choose before a game",
        address: "/codex?view=winning#difficulty",
        icon: speedIcon,
      },
      row("Quests", "Every answer and what it brings", ["quest"], "/quests"),
      row("Events", "The same of what happens to you", ["narrativeEvent"], "/quests?view=events"),
    ],
  },
];

const rows = contents.flatMap((group) => group.rows);

/** What has its list in the Codex, or a page of it. */
export const rowsHere = rows.filter(({ address }) => address.startsWith("/codex"));

export const rowOf = (kind: ListKind) => rows.find(({ kinds }) => kinds?.includes(kind));

/** Where the list of a kind is, if the contents have no table of it. */
export function listElsewhere(kind: ListKind): string | undefined {
  const row = rowOf(kind);
  // These stand with what they belong to: the tree of a class, and the Extractor of a resource.
  if (!row) return { heroSkillTree: "/heroes?view=skills", extractor: "/cities?view=resources", victoryCondition: "/codex?view=winning" }[kind as string];
  return row.address === contentsAddress({ kind: row.kinds![0] }) ? undefined : row.address;
}
