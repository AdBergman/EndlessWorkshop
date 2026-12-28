import { equipment as backendAnswer } from "@/game/answers/equipment";
import type { EquipmentAnswer, Item, LootPlace } from "@/game/equipmentTypes";
import type { EffectLine, Kind, Ref, Source } from "@/game/types";

/* The invented equipment of the backend with more items, so that every group of the page has some. For tests. */

const ref = (kind: Kind, name: string, key = name): Ref => ({ kind, key, name });
const lines = (condition: string, ...texts: string[]): EffectLine[] => [
  { text: [{ text: condition }] },
  ...texts.map((text) => ({ text: [{ text }], under: true as const })),
];

const lanterns = ref("majorFaction", "Lantern Guild", "Faction_Lantern");
const reeds = ref("majorFaction", "Reed Folk", "Faction_Reed");

const quest = (name: string, more: Partial<Source> = {}): Source => ({
  way: "quest",
  from: ref("quest", name),
  sometimes: false,
  onlyFor: [],
  ...more,
});

const aLight = ref("ability", "Counts as a light", "Ability_Upkeep");
const steadyHand = ref("ability", "Steady Hand");
const splash = ref("ability", "Splash");

function item(name: string, differences: Partial<Item>): Item {
  return {
    ref: ref("equipment", name),
    type: "armor",
    rarity: "common",
    bonus: {},
    abilities: [],
    sale: { dust: 10 },
    loot: [],
    sources: [],
    ...differences,
  };
}

const cellars: LootPlace = { where: "fortress", dangerLevel: 1, against: [], names: ["Old Cellar"] };
/** After it the same items are found as after the one that the backend has. */
const owls: LootPlace = { where: "battle", against: [], names: ["Owls"] };

export const inventedItems: EquipmentAnswer = {
  ...backendAnswer,
  loot: [...backendAnswer.loot, cellars, owls],
  items: [
    ...backendAnswer.items.map((one) => (one.ref.name === "Silver Snuffer" ? { ...one, loot: [...one.loot, 4, 5] } : one)),
    item("Eel Rod", {
      type: "bow",
      heroClass: "Fisher",
      range: 2,
      bonus: { might: 1 },
      abilities: [steadyHand, aLight],
      loot: [1],
    }),
    item("Reed Rod", {
      type: "bow",
      heroClass: "Fisher",
      range: 5,
      bonus: { might: 3 },
      abilities: [splash, aLight],
      sources: [quest("Low Water", { onlyFor: [reeds] })],
    }),
    item("Tin Coat", {
      rarity: "rare",
      bonus: { defense: 5, movement: 1 },
      loot: [1, 2, 3, 5],
      sources: [
        quest("High Water", { onlyFor: [reeds], sometimes: true }),
        quest("Dry Feet", { onlyFor: [lanterns], answer: "Trust" }),
        { way: "technology", from: ref("technology", "Tailors"), era: 2, sometimes: false, onlyFor: [] },
        ...["One", "Two", "Three", "Four"].map((name): Source => ({ way: "heroGear", from: ref("hero", name), sometimes: false, onlyFor: [] })),
      ],
    }),
    item("Bottled Flash", { type: "consumable", rarity: "uncommon", abilities: [splash], loot: [1] }),
  ],
  abilities: [
    ...backendAnswer.abilities.map((one) => (one.ref.key === aLight.key ? { ...one, effects: lines("At night:", "Shines") } : one)),
    { ref: steadyHand, effects: lines("When waiting:", "Adds 1 Fish") },
    {
      ref: splash,
      effects: lines("When thrown:", "Wets 3 Tiles"),
      active: { use: "Once in a battle", range: 2, tiles: 3, growsWith: ["might"] },
    },
  ],
};
