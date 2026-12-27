import { describe, expect, it } from "vitest";
import { Faction } from "@/types/dataTypes";
import type { QuestExplorerEntry } from "@/types/questTypes";
import {
    majorFactionInfoForQuest,
    getQuestCategoryKey,
    getQuestCategoryLabel,
    questFactionOptions,
    questMatchesSelectedMajorFaction,
} from "./questCategories";

const entry = (overrides: Partial<QuestExplorerEntry> = {}): QuestExplorerEntry => ({
    entryKey: "FactionQuest_KinOfSheredyn_Chapter01_Step01",
    title: "First Tide",
    summaryLines: [],
    questType: "Faction Quest",
    isMandatory: true,
    isKeyNarrativeBeat: false,
    aliases: [],
    navigation: {
        factionKey: "Faction_KinOfSheredyn",
        factionName: "Kin of Sheredyn",
        questLineKey: "FactionQuest_KinOfSheredyn",
        questLineName: "Kin of Sheredyn",
        chapter: 1,
        chapterLabel: "Chapter 1",
        step: 1,
        stepLabel: "Step 1",
        sequenceIndex: 0,
        chapterOrder: 1,
        stepOrder: 1,
        branchGroupKey: null,
        branchLabel: null,
        branchOrder: null,
        isBranchStart: true,
        isBranchEnd: false,
        previousEntryKeys: [],
        nextEntryKeys: [],
        failureEntryKeys: [],
        convergesIntoEntryKeys: [],
    },
    loreView: { sections: [] },
    strategyView: { objectives: [] },
    branches: [],
    quality: null,
    ...overrides,
});

describe("quest category mapping", () => {
    it.each([
        ["Faction Quest", "faction", "Faction Quests"],
        ["Major Faction", "faction", "Faction Quests"],
        ["Minor Faction", "minorFaction", "Minor Faction Quests"],
        ["Minor Faction Quest", "minorFaction", "Minor Faction Quests"],
        ["Curiosity", "world", "World Quests"],
        ["End Game", "other", "Other Quests"],
        ["Future Exporter Value", "other", "Other Quests"],
        [null, "other", "Other Quests"],
    ] as const)("maps %s to %s", (questType, key, label) => {
        expect(getQuestCategoryKey(questType)).toBe(key);
        expect(getQuestCategoryLabel(questType)).toBe(label);
    });

    it("matches faction quests against the selected global major faction aliases", () => {
        expect(questMatchesSelectedMajorFaction(entry(), {
            isMajor: true,
            enumFaction: Faction.KIN,
            uiLabel: "Kin",
            minorName: null,
        })).toBe(true);

        expect(questMatchesSelectedMajorFaction(entry(), {
            isMajor: true,
            enumFaction: Faction.LORDS,
            uiLabel: "Lords",
            minorName: null,
        })).toBe(false);
    });

    it("supports unknown factions and exact alternate selection without an enum lookup", () => {
        const sand = entry({ navigation: { ...entry().navigation, factionKey: "Faction_SandShaper" } });
        const faction = majorFactionInfoForQuest(sand)!;
        expect(faction.factionKey).toBe("Faction_SandShaper");
        expect(questMatchesSelectedMajorFaction(sand, faction)).toBe(true);
        expect(questMatchesSelectedMajorFaction(entry(), faction)).toBe(false);

        const alternate = entry({ navigation: { ...entry().navigation, factionKey: "Faction_KinOfSheredyn02" } });
        const selectedAlternate = majorFactionInfoForQuest(alternate)!;
        expect(questMatchesSelectedMajorFaction(alternate, selectedAlternate)).toBe(true);
        expect(questMatchesSelectedMajorFaction(entry(), selectedAlternate)).toBe(false);
    });

    it("does not faction-scope world, minor, or other quest categories", () => {
        expect(questMatchesSelectedMajorFaction(entry({ questType: "Curiosity" }), {
            isMajor: true,
            enumFaction: Faction.LORDS,
            uiLabel: "Lords",
            minorName: null,
        })).toBe(true);
    });
});

describe("questFactionOptions", () => {
    const factionEntry = (factionKey: string | null, questType = "Faction Quest") => entry({
        questType,
        navigation: { ...entry().navigation, factionKey, questLineKey: null },
    });

    it("lists each faction with a questline once, in the site's order, and new factions after them", () => {
        const options = questFactionOptions([
            factionEntry("Faction_SandShaper"),
            factionEntry("Faction_Necrophage02"),
            factionEntry("Faction_Necrophage"),
            factionEntry("Faction_KinOfSheredyn02"),
            factionEntry("MinorFaction_Gorog", "Minor Faction Quest"),
        ]);

        expect(options.map((option) => option.factionKey)).toEqual([
            "Faction_KinOfSheredyn",
            "Faction_Necrophage",
            "Faction_SandShaper",
        ]);
    });
});
