import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient, type AdminLatestImport, type SeoRegenerationResult } from "./apiClient";

function jsonResponse(payload: unknown, init: Partial<Response> = {}) {
    return {
        ok: init.ok ?? true,
        status: init.status ?? 200,
        json: vi.fn().mockResolvedValue(payload),
        text: vi.fn().mockResolvedValue(""),
    };
}

function textResponse(body: string, status = 500) {
    return {
        ok: false,
        status,
        json: vi.fn(),
        text: vi.fn().mockResolvedValue(body),
    };
}

function noContentResponse() {
    return {
        ok: true,
        status: 204,
        json: vi.fn(),
        text: vi.fn(),
    };
}

function stubFetch(response: unknown) {
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

describe("apiClient contract", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each([
        ["getDistricts", () => apiClient.getDistricts(), "/api/districts"],
        ["getImprovements", () => apiClient.getImprovements(), "/api/improvements"],
        ["getTechs", () => apiClient.getTechs(), "/api/techs"],
        ["getUnits", () => apiClient.getUnits(), "/api/units"],
        ["getFactions", () => apiClient.getFactions(), "/api/factions"],
        ["getHeroes", () => apiClient.getHeroes(), "/api/heroes"],
        ["getSkills", () => apiClient.getSkills(), "/api/skills"],
        ["getCodex", () => apiClient.getCodex(), "/api/codex"],
        ["getCodexIdentities", () => apiClient.getCodexIdentities(), "/api/codex/identities"],
        ["getCodexCategory", () => apiClient.getCodexCategory("minor factions"), "/api/codex?category=minor%20factions"],
        ["getCodexSummary", () => apiClient.getCodexSummary(), "/api/codex/summary"],
        ["getQuestExplorer", () => apiClient.getQuestExplorer(), "/api/quests/explorer"],
        ["getDataFreshness", () => apiClient.getDataFreshness(), "/api/data-freshness"],
    ])("fetches %s from the expected read endpoint", async (_name, callClient, expectedUrl) => {
        const payload = [{ id: "payload" }];
        const fetchMock = stubFetch(jsonResponse(payload));

        await expect(callClient()).resolves.toBe(payload);

        expect(fetchMock).toHaveBeenCalledWith(expectedUrl, undefined);
    });

    it("regenerates SEO pages with the admin token header", async () => {
        const payload: SeoRegenerationResult = {
            generatedCount: 2,
            generatedRoutes: ["/codex/a", "/units/b"],
            skippedCount: 0,
            skippedByReason: {},
            warnings: [],
            errors: [],
            sitemapUpdated: true,
        };
        const fetchMock = stubFetch(jsonResponse(payload));

        await expect(apiClient.regenerateSeoPagesAdmin("admin-token")).resolves.toBe(payload);

        expect(fetchMock).toHaveBeenCalledWith("/api/admin/seo/regenerate", {
            method: "POST",
            headers: {
                "X-Admin-Token": "admin-token",
            },
        });
    });

    it("fetches the latest admin import state with the admin token header", async () => {
        const payload: AdminLatestImport = {
            available: true,
            runKey: "run-1",
            trigger: "MANUAL_ADMIN",
            status: "SUCCESS",
            startedAtUtc: "2026-06-23T10:00:00Z",
            completedAtUtc: "2026-06-23T10:01:00Z",
            sourceLabel: "admin-upload",
            fileCount: 1,
            importedFileCount: 1,
            skippedFileCount: 0,
            failedFileCount: 0,
            counts: { received: 2, inserted: 1, updated: 1, unchanged: 0, deleted: 0, failed: 0 },
            game: "Endless Legend 2",
            gameVersion: "0.82",
            exporterVersion: "1.0.0",
            exportedAtUtc: "2026-06-22T05:57:36Z",
            notes: null,
            fileResults: [],
        };
        const fetchMock = stubFetch(jsonResponse(payload));

        await expect(apiClient.getLatestImportAdmin("admin-token")).resolves.toBe(payload);

        expect(fetchMock).toHaveBeenCalledWith("/api/admin/import/latest", {
            headers: {
                "X-Admin-Token": "admin-token",
            },
        });
    });

    it("returns undefined for 204 JSON endpoints without parsing a body", async () => {
        const response = noContentResponse();
        stubFetch(response);

        await expect(apiClient.getUnits()).resolves.toBeUndefined();

        expect(response.json).not.toHaveBeenCalled();
    });

    it("includes response text in thrown HTTP errors", async () => {
        stubFetch(textResponse("validation failed", 422));

        await expect(apiClient.getUnits()).rejects.toThrow(
            "HTTP error! status: 422, body: validation failed"
        );
    });
});
