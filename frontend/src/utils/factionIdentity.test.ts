import { describe, expect, it } from "vitest";
import { factionIdentityToken, factionInfoForKey } from "./factionIdentity";

describe("imported faction identity", () => {
    it("knows a faction by its key and by the words of older data", () => {
        expect(factionIdentityToken("Sand Shaper")).toBe(factionIdentityToken("Faction_SandShaper"));
        expect(factionIdentityToken("Kin of Sheredyn")).toBe(factionIdentityToken("KIN"));
        expect(factionIdentityToken("Kin")).not.toBe(factionIdentityToken("Faction_SandShaper"));
    });

    it("keeps alternate identity distinct even when its public label matches the base faction", () => {
        const alternate = factionInfoForKey("Faction_KinOfSheredyn02", "Kin");
        expect(factionIdentityToken(alternate.factionKey)).toBe(factionIdentityToken("Kin Of Sheredyn02"));
        expect(factionIdentityToken(alternate.factionKey)).not.toBe(factionIdentityToken("Kin"));
    });
});
