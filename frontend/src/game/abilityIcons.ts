/** The abilities of units with a picture of the game, by their keys without "UnitAbility_". They lie in two folders. */
const inBattle =
  "LeechingSeeding_1 LeechingSeeding_2 BloodMending_1 BloodMending_2 Frenzy BreachingAttack_1 TeamPlayer_1 TeamPlayer_2 " +
  "CorruptionBurst CorruptionSpreading Cruel Cumbersome DefensiveAura_1 DefensiveAura_2 DefensivePlate StandAlone Momentum_1 " +
  "Momentum_2 Devoration GruesomeRegeneration Careful_1 Careful_2 Tripping_1 Tripping_2 Infection InspiringStrike_1 " +
  "InspiringStrike_2 LeechingStrike_1 LeechingStrike_2 SoulTransfer NeverYielding Obliteration Opportunist_1 Opportunist_2 " +
  "ProtectiveOversight RangedRetaliate RockChrysalid LineAttack_1 LineAttack_2 SeismicSlash BreachingAttack_2 Preparation_1 " +
  "Preparation_2 StonyEffigy Targeting Terror_1 Terror_2 ToxicPulse Warmaster WeakeningStrike_1 WeakeningStrike_2 Cleave_1 " +
  "Cleave_2 Class_BonusVsFlying Class_BonusVsInfantry Class_BonusVsJuggernaught Class_BonusVsRanged";
const always =
  "Aware NoRetaliate LaserCall DefenseExpert_1 DefenseExpert_2 Immuable Fly Patroller_1 Patroller_2 Ranged_3 Ranged_4 Ranged_5 " +
  "SandShift ShieldMastery_1 ShieldMastery_2 Quickfooted AlwaysRetaliate";

const filesOf = (names: string, folder: string) =>
  names.split(" ").map((name) => [`UnitAbility_${name}`, `${folder}/UI_UnitAbility_${name}`]);

const files: Record<string, string> = {
  ...Object.fromEntries([...filesOf(inBattle, "battle-abilities"), ...filesOf(always, "unit-abilities")]),
  // These are written another way in the names of the files.
  UnitAbility_Aoe_1: "battle-abilities/UI_UnitAbility_AoE_1",
  UnitAbility_Aoe_2: "battle-abilities/UI_UnitAbility_AoE_2",
  // The game has one drawing for Hero and Juggernaut, in two files.
  UnitAbility_Class_BonusVsHero: "battle-abilities/UI_UnitAbility_Class_BonusVsHeroes",
  UnitAbility_InpenetrableMomentum: "unit-abilities/UI_UnitAbility_ImprenableMomentum",
  UnitAbility_RighteousWrath: "unit-abilities/UI_UnitAbility_RighteousWarth",
  UnitAbility_PushingDefense: "battle-abilities/UI_UnitAbility_Push_1",
};

/** Undefined for an ability that the game has no picture of. */
export const abilityIcon = (key: string): string | undefined => files[key] && `/svg/${files[key]}.svg`;

export const allAbilityIcons = Object.keys(files).map((key) => abilityIcon(key)!);
