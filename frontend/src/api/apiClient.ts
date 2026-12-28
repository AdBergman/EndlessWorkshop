import { District, Improvement, Tech, Unit, Codex, CodexIdentityRecord, CodexKindSummary, RichFaction, Hero, Skills } from "@/types/dataTypes";
import type { QuestExplorerResponse } from "@/types/questTypes";

export type SeoRegenerationResult = {
    generatedCount: number;
    generatedRoutes: string[];
    skippedCount: number;
    duplicateCount?: number;
    skippedByReason: Record<string, number>;
    missingReferenceAudit?: {
        artifact: string;
        unresolvedReferences: number;
        resolutionPercentage: number;
        topUnresolvedCategories: string[];
        ownershipBuckets?: Array<{
            classification: string;
            unresolvedCount: number;
            uniqueReferenceKeys: number;
            percentageOfTotalUnresolved: number;
            owner: string;
        }>;
        duplicateAliasImpact?: {
            resolvedReferences: number;
            uniqueReferenceKeys: number;
            examples: string[];
        };
        presentButFilteredReasons?: Array<{
            reason: string;
            unresolvedCount: number;
        }>;
    };
    exportKindCounts?: Record<
        string,
        {
            generatedCount: number;
            skippedCount: number;
            duplicateCount: number;
        }
    >;
    warnings: string[];
    errors: string[];
    sitemapUpdated: boolean;
};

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

export type AdminImportCounts = {
    received: number;
    inserted: number;
    updated: number;
    unchanged: number;
    deleted: number;
    failed: number;
};

export type AdminLatestImportFileResult = {
    filename: string | null;
    folder: string | null;
    exportKind: string | null;
    importKind: string | null;
    status: string | null;
    skipReason: string | null;
    errorMessage: string | null;
    counts: AdminImportCounts;
    durationMs: number | null;
    fileSha256Short: string | null;
};

export type AdminLatestImport = {
    available: boolean;
    runKey: string | null;
    trigger: string | null;
    status: string | null;
    startedAtUtc: string | null;
    completedAtUtc: string | null;
    sourceLabel: string | null;
    fileCount: number;
    importedFileCount: number;
    skippedFileCount: number;
    failedFileCount: number;
    counts: AdminImportCounts;
    game: string | null;
    gameVersion: string | null;
    exporterVersion: string | null;
    exportedAtUtc: string | null;
    notes: string | null;
    fileResults: AdminLatestImportFileResult[];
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
    getDistricts: () => fetcherJson<District[]>("/districts"),
    getImprovements: () => fetcherJson<Improvement[]>("/improvements"),
    getTechs: () => fetcherJson<Tech[]>("/techs"),
    getUnits: () => fetcherJson<Unit[]>("/units"),
    getFactions: () => fetcherJson<RichFaction[]>("/factions"),
    getHeroes: () => fetcherJson<Hero[]>("/heroes"),
    getSkills: () => fetcherJson<Skills>("/skills"),
    getCodex: () => fetcherJson<Codex[]>("/codex"),
    getCodexIdentities: () => fetcherJson<CodexIdentityRecord[]>("/codex/identities"),
    getCodexCategory: (category: string) =>
        fetcherJson<Codex[]>(`/codex?category=${encodeURIComponent(category)}`),
    getCodexSummary: () => fetcherJson<CodexKindSummary[]>("/codex/summary"),
    getQuestExplorer: () => fetcherJson<QuestExplorerResponse>("/quests/explorer"),
    getDataFreshness: () => fetcherJson<DataFreshness>("/data-freshness"),

    regenerateSeoPagesAdmin: (adminToken: string) =>
        fetcherJson<SeoRegenerationResult>("/admin/seo/regenerate", {
            method: "POST",
            headers: {
                "X-Admin-Token": adminToken,
            },
        }),

    getLatestImportAdmin: (adminToken: string) =>
        fetcherJson<AdminLatestImport>("/admin/import/latest", {
            headers: {
                "X-Admin-Token": adminToken,
            },
        }),
};
