import { describe, expect, it } from "vitest";
import type { CodexEntry } from "@/types/dataTypes";
import { getVictoryConditionArchivePreviewLines } from "./CodexSummaryArchiveViewModel";

const condition = (facts: CodexEntry["facts"]): CodexEntry => ({
    exportKind: "victoryconditions",
    entryKey: "VictoryCondition_Test",
    displayName: "Stature",
    descriptionLines: [],
    referenceKeys: [],
    facts,
    sections: [],
});

describe("getVictoryConditionArchivePreviewLines", () => {
    it("reads the goal and target of the current export", () => {
        expect(getVictoryConditionArchivePreviewLines(condition([
            { label: "Goal", value: "Pacify villages" },
            { label: "Target", value: "17" },
            { label: "Target varies with", value: "Map size and number of major empires" },
        ]))).toEqual([
            { key: "goal", label: "Goal", value: "Pacify villages: 17" },
            { key: "varies", label: "Target varies with", value: "Map size and number of major empires" },
        ]);
    });

    it("still reads the older field names", () => {
        expect(getVictoryConditionArchivePreviewLines(condition([
            { label: "Objective", value: "Final era technologies" },
        ]))).toEqual([{ key: "objective", label: "Objective", value: "Final era technologies" }]);
    });
});
