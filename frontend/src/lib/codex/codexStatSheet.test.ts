import { describe, expect, it } from "vitest";
import type { CodexEntry } from "@/types/dataTypes";
import { buildCodexStatSheet, getNextRosterSort, sortCodexRosterEntries } from "./codexStatSheet";

function unit(entryKey: string, lines: string[], exportKind = "units"): CodexEntry {
    return {
        exportKind,
        entryKey,
        displayName: entryKey,
        descriptionLines: [],
        referenceKeys: [],
        facts: [],
        sections: [{ title: "Stats", lines }],
    };
}

describe("codexStatSheet", () => {
    it("reads plain stats as values, without the plus sign that made them look like bonuses", () => {
        const sheet = buildCodexStatSheet(unit("Archer", [
            "+140 [Health] Health",
            "+5% [Focus] Critical",
            "+10 [DustColored] Dust Upkeep",
        ]));

        expect(sheet.values.health).toEqual({ amount: 140, text: "140" });
        expect(sheet.values.critical).toEqual({ amount: 5, text: "5%" });
        expect(sheet.values.upkeep).toEqual({ amount: 10, text: "10" });
        expect(sheet.values.defense).toBeUndefined();
        expect(sheet.extraLines).toEqual([]);
    });

    it("keeps conditional lines as text instead of mistaking them for the base stat", () => {
        const sheet = buildCodexStatSheet(unit("Guard", [
            "+20 [Defense] Defense",
            "+5 Additional [Defense] Defense while Defending",
        ]));

        expect(sheet.values.defense?.text).toBe("20");
        expect(sheet.extraLines).toEqual(["+5 Additional [Defense] Defense while Defending"]);
    });

    it("merges a repeated value and shows both when the export lists two different ones", () => {
        expect(buildCodexStatSheet(unit("Apprentice", [
            "3 [VisionRange] Vision Range",
            "+3 [VisionRange] Vision Range",
        ])).values.vision?.text).toBe("3");

        expect(buildCodexStatSheet(unit("Seer", [
            "+3 [MovementPoints] Movement Points",
            "+1 [MovementPoints] Movement Points",
        ], "heroes")).values.movement?.text).toBe("3 +1");
    });

    it("sorts by a stat with missing values last in both directions", () => {
        const entries = [
            unit("None", ["+100 [Health] Health"]),
            unit("Low", ["+5 [Defense] Defense"]),
            unit("High", ["+30 [Defense] Defense"]),
        ];
        const keys = (direction: "asc" | "desc") =>
            sortCodexRosterEntries(entries, { key: "defense", direction }).map((entry) => entry.entryKey);

        expect(keys("desc")).toEqual(["High", "Low", "None"]);
        expect(keys("asc")).toEqual(["Low", "High", "None"]);
        expect(sortCodexRosterEntries(entries, null).map((entry) => entry.entryKey)).toEqual(["None", "Low", "High"]);
    });

    it("cycles a column from high to low, to low to high, to the original order", () => {
        const first = getNextRosterSort(null, "health");
        const second = getNextRosterSort(first, "health");

        expect(first).toEqual({ key: "health", direction: "desc" });
        expect(second).toEqual({ key: "health", direction: "asc" });
        expect(getNextRosterSort(second, "health")).toBeNull();
        expect(getNextRosterSort(first, "damage")).toEqual({ key: "damage", direction: "desc" });
    });
});
