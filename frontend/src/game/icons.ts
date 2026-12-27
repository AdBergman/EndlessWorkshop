/** Icons of the game by the name the answers use. A new page adds the ones it meets. */
const textIcons: Record<string, { file: string; color?: string }> = {
  AttackRange: { file: "unit-abilities/UI_UnitAbility_Ranged_3" },
  Damage: { file: "heroes/UI_UnitItem_Damage", color: "#c872fc" },
  Defense: { file: "abilities/UI_UnitItem_Defense" },
  Experience: { file: "common/UI_Common_ExperiencePoints" },
  Focus: { file: "units/UI_UnitItem_Focus" },
  Fortification: { file: "common/UI_Common_Fortification", color: "#e0697a" },
  FortificationColored: { file: "common/UI_Common_Fortification", color: "#e0697a" },
  Health: { file: "units/UI_UnitItem_Health" },
  MovementPoints: { file: "status-effects/UI_UnitItem_MovementPoints" },
  Shield: { file: "other/UI_UnitItem_Shield" },
  VisionRange: { file: "status-effects/UI_UnitItem_Vision" },
};

const unitClassIcons: Record<string, string> = {
  UnitClass_Cavalry: "units/UI_UnitItem_UnitClass_Cavalry",
  UnitClass_CavalryRanged: "units/UI_UnitItem_UnitClass_CavalryRanged",
  UnitClass_Flying: "units/UI_UnitItem_UnitClass_Flying",
  UnitClass_FlyingRanged: "units/UI_UnitItem_UnitClass_FlyingRanged",
  UnitClass_FlyingSwarm: "units/UI_UnitItem_UnitClass_FlyingSwarm",
  UnitClass_Infantry: "constructibles/UI_UnitItem_UnitClass_Melee",
  UnitClass_Juggernaught: "units/UI_UnitItem_UnitClass_Juggernaught",
  UnitClass_JuggernaughtRanged: "units/UI_UnitItem_UnitClass_RangedJuggernaught",
  UnitClass_Ranged: "units/UI_UnitItem_UnitClass_Ranged",
  UnitClass_Swarm: "units/UI_UnitItem_UnitClass_Swarm",
};

const address = (file: string) => `/svg/${file}.svg`;

/** Undefined for an icon this site has no picture of: the word beside it is enough. */
export function textIcon(name: string) {
  const icon = textIcons[name];
  return icon && { src: address(icon.file), color: icon.color };
}

export function unitClassIcon(classKey: string): string | undefined {
  const file = unitClassIcons[classKey];
  return file && address(file);
}
