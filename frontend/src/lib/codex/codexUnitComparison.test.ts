import { describe, expect, it } from "vitest";
import type { CodexEntry } from "@/types/dataTypes";
import { buildCodexUnitComparison } from "./codexUnitComparison";

function unit(entryKey: string, lines: string[], abilities: string[]): CodexEntry {
    return {
        exportKind: "units",
        entryKey,
        displayName: entryKey,
        descriptionLines: [],
        referenceKeys: [],
        facts: [],
        sections: [
            { title: "Stats", lines },
            {
                title: "Granted abilities",
                lines: [],
                items: abilities.map((label) => ({ label, referenceKey: `UnitAbility_${label}`, facts: [], lines: [] })),
            },
        ],
    };
}

describe("codexUnitComparison", () => {
    const archer = unit("Archer", ["+140 [Health] Health", "+10 [DustColored] Dust Upkeep"], ["Ranged", "Teamwork"]);
    const heavy = unit("Heavy Archer", ["+160 [Health] Health", "+15 [DustColored] Dust Upkeep"], ["Ranged", "Pierce"]);
    const comparison = buildCodexUnitComparison(archer, "Archer", {
        previousUnit: null,
        evolvesInto: [{ entry: heavy, label: "Heavy Archer" }],
    });
    const delta = (key: string) => comparison.rows.find((row) => row.stat.key === key)?.cells[1]?.delta;

    it("compares each evolution with the unit being read", () => {
        expect(comparison.columns.map((column) => column.role)).toEqual(["current", "next"]);
        expect(delta("health")).toEqual({ text: "+20", isBetter: true });
    });

    it("treats a higher upkeep as worse", () => {
        expect(delta("upkeep")).toEqual({ text: "+5", isBetter: false });
    });

    it("leaves out stats nobody has and lists ability differences both ways", () => {
        expect(comparison.rows.map((row) => row.stat.key)).toEqual(["health", "upkeep"]);
        expect(comparison.addedAbilities[1]?.map((ability) => ability.label)).toEqual(["Pierce"]);
        expect(comparison.missingAbilities[1]?.map((ability) => ability.label)).toEqual(["Teamwork"]);
    });
});
