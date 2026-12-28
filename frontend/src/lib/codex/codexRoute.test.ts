import { describe, expect, it } from "vitest";

import { getCanonicalCodexIdentityRoute } from "@/lib/codex/codexRoute";

describe("Codex canonical identity routing", () => {
    it("uses category plus the stable key, also for entries that no list shows", () => {
        expect(getCanonicalCodexIdentityRoute({ entryKey: "Population_Minor_Ametrine", routeKind: " populations " }))
            .toEqual({ category: "populations", entry: "Population_Minor_Ametrine" });
        expect(getCanonicalCodexIdentityRoute({ entryKey: "ActionCostModifier_RaiseRuin_Decrease_00", routeKind: "Modifiers" }))
            .toEqual({ category: "modifiers", entry: "ActionCostModifier_RaiseRuin_Decrease_00" });
    });

    it("rejects incomplete route identities instead of inventing a route", () => {
        expect(getCanonicalCodexIdentityRoute({ entryKey: "Modifier_A", routeKind: " " })).toBeNull();
        expect(getCanonicalCodexIdentityRoute({ entryKey: "", routeKind: "modifiers" })).toBeNull();
    });
});
