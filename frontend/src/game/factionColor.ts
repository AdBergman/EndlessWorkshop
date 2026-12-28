/** Colours of this site, not of the game, so that a faction is found at a glance in a table. */
const colors: Record<string, string> = {
  Faction_AlternateNecrophage: "#7fae5e",
  Faction_Aspect: "#b49cf3",
  Faction_KinOfSheredyn: "#70afff",
  Faction_LastLord: "#ef8079",
  Faction_Mukag: "#55d7df",
  Faction_Necrophage: "#b0d67a",
  Faction_SandShaper: "#f0d264",
  Faction_UnitedEmpire: "#a9c1e8",
};

const otherColor = "#e4ae70";

export const factionColor = (faction: { key: string } | undefined) => colors[faction?.key ?? ""] ?? otherColor;

/** Hard to tell apart for readers who see red and green alike: nearer than 6 in OKLab, as they see them. */
const alike = [
  [colors.Faction_Aspect, colors.Faction_KinOfSheredyn],
  [colors.Faction_Mukag, colors.Faction_UnitedEmpire],
  [colors.Faction_Necrophage, colors.Faction_SandShaper],
  [colors.Faction_Necrophage, otherColor],
  [colors.Faction_AlternateNecrophage, colors.Faction_LastLord],
  [colors.Faction_AlternateNecrophage, otherColor],
];

export const looksAlike = (one: string, other: string) => one === other || alike.some((pair) => pair.includes(one) && pair.includes(other));
