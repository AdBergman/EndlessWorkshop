import type { FactionInfo } from "@/types/dataTypes";

const legacyFactions = [
    { key: "Faction_KinOfSheredyn", value: "KIN", label: "Kin", aliases: ["kin", "kinofsheredyn", "sheredyn"] },
    { key: "Faction_LastLord", value: "LORDS", label: "Lords", aliases: ["lord", "lords", "lastlord", "lastlords"] },
    { key: "Faction_Aspect", value: "ASPECTS", label: "Aspects", aliases: ["aspect", "aspects"] },
    { key: "Faction_Necrophage", value: "NECROPHAGES", label: "Necrophages", aliases: ["necrophage", "necrophages", "necro"] },
    { key: "Faction_Mukag", value: "TAHUK", label: "Tahuk", aliases: ["mukag", "tahuk", "tahuks"] },
];

const compactFactionToken = (value: string) => value.trim()
    .replace(/^(?:Faction|MinorFaction)[_ ]/i, "")
    .replace(/[^a-z0-9]/gi, "").toLowerCase();

const legacyFaction = (value: string) => {
    const token = compactFactionToken(value);
    return legacyFactions.find((faction) => faction.aliases.includes(token));
};

export function factionIdentityToken(value: string | null | undefined): string {
    const raw = value ?? "";
    return compactFactionToken(legacyFaction(raw)?.key ?? raw);
}

export function factionInfoForKey(value: string, label?: string): FactionInfo {
    const raw = value.trim();
    const known = legacyFaction(raw);
    const token = raw.replace(/^Faction[_ ]/i, "");
    return {
        isMajor: true,
        factionKey: known?.key ?? (raw.startsWith("Faction_") ? raw : `Faction_${token}`),
        enumFaction: known?.value ?? token.toUpperCase(),
        uiLabel: label ?? known?.label ?? token.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]/g, " "),
        minorName: null,
    };
}
