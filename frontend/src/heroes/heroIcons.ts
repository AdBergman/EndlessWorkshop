import { abilityIcon } from "@/game/abilityIcons";
import type { Item } from "@/game/equipmentTypes";

/* The pictures of the game for what a hero learns and wears. The names of their files follow the keys, but not all of them exist. */

/** Of skills. They lie in two folders. */
const inBattle =
  "Archer04 Archer05 Archer06 Archer08 Archer11 Archer12 Aspect02 Aspect04 Aspect_Archer01 Aspect_Archer02 Aspect_Defender01 " +
  "Aspect_Defender02 Aspect_Warrior01 Aspect_Warrior02 Caster04 Caster06 Caster07 Caster08 Caster09 Common01 Common03 Defender01 " +
  "Defender07 Defender09 Defender11 Defender12 KinOfSheredyn02 KinOfSheredyn04 KinOfSheredyn_Archer01 KinOfSheredyn_Archer02 " +
  "KinOfSheredyn_Defender01 KinOfSheredyn_Defender02 KinOfSheredyn_Warrior01 KinOfSheredyn_Warrior02 LastLord01 LastLord02 LastLord05 " +
  "LastLord_Caster01 LastLord_Caster02 LastLord_Defender01 LastLord_Defender02 LastLord_Warrior01 LastLord_Warrior02 " +
  "MinorFaction_Ametrine01 MinorFaction_Blackhammer01 MinorFaction_Common03 MinorFaction_DaughterOfBor01 MinorFaction_DaughterOfBor02 " +
  "MinorFaction_Foundling01 MinorFaction_Gorog01 MinorFaction_Gorog02 MinorFaction_GreenScion01 MinorFaction_HoyAndLadhran01 " +
  "MinorFaction_Hydracorn01 MinorFaction_Hydracorn02 MinorFaction_Noquensii01 MinorFaction_Sollusk01 MinorFaction_TheConsortium01 " +
  "MinorFaction_UnseeingSeer01 MinorFaction_Xavius01 Mukag01 Mukag02 Mukag03 Mukag04 Mukag05 Mukag_Archer01 Mukag_Archer02 " +
  "Mukag_Caster01 Mukag_Caster02 Mukag_Defender01 Mukag_Defender02 Necrophage01 Necrophage05 Necrophage_Archer01 Necrophage_Archer02 " +
  "Necrophage_Defender01 Necrophage_Defender02 Necrophage_Warrior01 Stellar01 Stellar02 Stellar_Caster_02 Stellar_Defender_01 " +
  "Stellar_Defender_02 Stellar_Warrior_01 Stellar_Warrior_02 Warrior04 Warrior05 Warrior10 Warrior11";
const always =
  "Archer02 Archer09 Aspect01 Aspect03 Aspect05 Caster05 Caster11 Caster12 Common02 Common04 Common05 Defender02 Defender03 Defender05 " +
  "KinOfSheredyn01 KinOfSheredyn03 KinOfSheredyn05 LastLord03 LastLord04 MinorFaction_Ametrine02 MinorFaction_Blackhammer02 " +
  "MinorFaction_Common01 MinorFaction_Common02 MinorFaction_Common04 MinorFaction_Common05 MinorFaction_Foundling02 " +
  "MinorFaction_GreenScion02 MinorFaction_HoyAndLadhran02 MinorFaction_Noquensii02 MinorFaction_Ochling01 MinorFaction_Ochling02 " +
  "MinorFaction_Oneroi01 MinorFaction_Oneroi02 MinorFaction_Sollusk02 MinorFaction_TheConsortium02 MinorFaction_UnseeingSeer02 " +
  "MinorFaction_Xavius02 Necrophage02 Necrophage03 Necrophage04 Necrophage_Warrior02 Stellar03 Stellar04 Stellar05 Stellar_Caster_01 " +
  "Warrior01 Warrior02 Warrior07 Warrior09";

/** "HeroSkill_Stellar_Caster01" has the file "…_Stellar_Caster_01". */
const skillFilesOf = (names: string, folder: string) =>
  names.split(" ").map((name) => [`HeroSkill_${name.replace(/_(\d+)$/, "$1")}`, `${folder}/UI_UnitAbility_Hero_${name}`]);

const skillFiles: Record<string, string> = Object.fromEntries([
  ...skillFilesOf(inBattle, "battle-abilities"),
  ...skillFilesOf(always, "unit-abilities"),
]);

/** Of what an item does by itself, by the ends of their keys. */
const passives =
  "01 02 03 04 05 06 07 08 10 11 12 13 14 15 16 17_1 18 19 20 21 22_1 22_2 23 24 27 28 29 30 32 33 34 35_1 35_2 36 37 38 39 40 41 42 " +
  "44 45 46 47 48 49 50 51 52 53";
/** Of what somebody has to use. The names of the files say the class. */
const actives = [
  ...["01_1 Archer01", "01_2 Archer02", "01_3 Archer03", "02_1 Defender01", "02_2 Defender02", "02_3 Defender03"],
  ...["03_1 Warrior01", "03_2 Warrior02", "03_3 Warrior03", "07 Caster01", "18_2 Caster02"],
].map((one) => one.split(" "));

const itemFiles: Record<string, string> = {
  ...Object.fromEntries([
    ...passives.split(" ").map((end) => [`Hero_BattleAbility_Equipment_Passive_${end}`, `Hero_BattleAbility_Equipment_Passive${end}`]),
    ...actives.map(([end, file]) => [`Hero_ActiveSkill_Equipment_${end}`, `Hero_ActiveSkill_Common_Equipment_${file}`]),
  ]),
  PreparedBreakRetaliation: "PreparedBreakRetaliation",
  RestingAura_2: "RestingAura_2",
};

/** The heroes of no faction have a mark of their own. */
const markFiles: Record<string, string> = { Hero_World_Hissho: "Hissho", Hero_World_Horatio: "Horatio", Hero_World_Opbot: "Opbot" };

const weapon = "equipment/UI_Hero_Equipment_Weapon";
const placeFiles: Record<Item["type"], string> = {
  oneHanded: weapon,
  twoHanded: weapon,
  bow: weapon,
  exotic: weapon,
  armor: "battle-abilities/UI_Hero_Equipment_Armor",
  accessory: "battle-abilities/UI_Hero_Equipment_Accessory",
  consumable: "battle-abilities/UI_Hero_Equipment_Consumable",
  pet: "equipment/UI_Hero_Equipment_Pet",
};

const svg = (file: string | undefined) => file && `/svg/${file}.svg`;

/* Undefined where the game has no picture. */
export const skillIcon = (key: string) => svg(skillFiles[key]);
export const markOf = (key: string) => svg(markFiles[key] && `heroes/UI_Hero_World_Heroes_${markFiles[key]}_Icon`);
export function itemAbilityIcon(key: string) {
  const file = itemFiles[key.replace("UnitAbility_", "")];
  return svg(file && `battle-abilities/UI_UnitAbility_${file}`) ?? abilityIcon(key);
}

/** Where a hero wears it. */
export const placeIcon = (type: Item["type"]) => svg(placeFiles[type])!;

export const allHeroIcons = [
  ...Object.keys(skillFiles).map(skillIcon),
  ...Object.keys(itemFiles).map(itemAbilityIcon),
  ...Object.keys(markFiles).map(markOf),
  ...Object.values(placeFiles).map(svg),
];
