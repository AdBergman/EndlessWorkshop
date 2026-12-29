import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";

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
        ["getTechs", () => apiClient.getTechs(), "/api/techs"],
        ["getUnits", () => apiClient.getUnits(), "/api/units"],
        ["getCodex", () => apiClient.getCodex(), "/api/codex"],
        ["getCodexIdentities", () => apiClient.getCodexIdentities(), "/api/codex/identities"],
        ["getCodexCategory", () => apiClient.getCodexCategory("minor factions"), "/api/codex?category=minor%20factions"],
        ["getCodexSummary", () => apiClient.getCodexSummary(), "/api/codex/summary"],
        ["getDataFreshness", () => apiClient.getDataFreshness(), "/api/data-freshness"],
    ])("fetches %s from the expected read endpoint", async (_name, callClient, expectedUrl) => {
        const payload = [{ id: "payload" }];
        const fetchMock = stubFetch(jsonResponse(payload));

        await expect(callClient()).resolves.toBe(payload);

        expect(fetchMock).toHaveBeenCalledWith(expectedUrl, undefined);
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
