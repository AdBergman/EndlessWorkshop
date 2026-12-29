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
      row("Traits", ["trait"], { note: "What a faction or a Hero is like" }),
      row("Treaties", ["treaty"], { address: "/factions?view=treaties" }),
      row("Notables", ["notable"], { note: "Who can sit in your Council" }),
      row("Council effects", ["councilorEffect"], { note: "What a Councilor gives" }),
      row("Companion effects", ["partnerEffect"], { note: "What one gives beside a Hero" }),
      row("Public opinion", ["publicOpinion"], { note: "Why empires like you or not" }),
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
      row("Statuses", ["status"], { address: "/codex?view=effects&kind=status", note: "What an ability or an event leaves" }),
      row("Battle skills", ["battleSkill"], { note: "Special attacks of a few Units" }),
    ],
  },
  {
    name: "Realm",
    rows: [
      row("Technologies", ["technology"], { address: "/tech" }),
      row("Era effects", ["eraEffect"], { note: "What comes with a new Era" }),
      row("Districts", ["district"], { address: "/cities?view=districts" }),
      row("Improvements", ["improvement"], { address: "/cities" }),
      row("Resources", ["resource"], { address: "/cities?view=resources" }),
      row("Resource deposits", ["resourceDeposit"]),
      row("Price changes", ["costModifier"], { note: "What makes something cost less" }),
      row("Actions", ["action", "constructionAction", "factionAction"], { note: "What you can order" }),
      row("Anomalies, terrains, wonders", ["pointOfInterest", "terrain", "naturalWonder"]),
    ],
  },
  {
    name: "The game",
    rows: [
      row("Words", ["term"], { address: "/codex?view=words", note: "What the game means by them" }),
      row("Ways to win", ["victoryPath"], { address: "/codex?view=winning" }),
      row("Deeds", ["deed"], { address: "/codex?view=winning#deeds", note: "For the first empire that does it" }),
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
