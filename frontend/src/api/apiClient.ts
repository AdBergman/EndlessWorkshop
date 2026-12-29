import { Tech, Unit, Codex, CodexIdentityRecord, CodexKindSummary } from "@/types/dataTypes";

export type DataFreshness = {
    available: boolean;
    latestImportAtUtc: string | null;
    game: string | null;
    gameVersion: string | null;
    exporterVersion: string | null;
    exportedAtUtc: string | null;
    sourceLabel: string | null;
    importedFileCount: number;
    importedKinds: string[];
    note: string | null;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

async function fetcherJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, options);

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`HTTP error! status: ${response.status}, body: ${text}`);
    }

    if (response.status === 204) {
        return undefined as unknown as T;
    }

    return response.json();
}

export const apiClient = {
    getTechs: () => fetcherJson<Tech[]>("/techs"),
    getUnits: () => fetcherJson<Unit[]>("/units"),
    getCodex: () => fetcherJson<Codex[]>("/codex"),
    getCodexIdentities: () => fetcherJson<CodexIdentityRecord[]>("/codex/identities"),
    getCodexCategory: (category: string) =>
        fetcherJson<Codex[]>(`/codex?category=${encodeURIComponent(category)}`),
    getCodexSummary: () => fetcherJson<CodexKindSummary[]>("/codex/summary"),
    getDataFreshness: () => fetcherJson<DataFreshness>("/data-freshness"),
};
