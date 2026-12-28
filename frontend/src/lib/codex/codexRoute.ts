import { normalizeCodexKind } from "@/lib/codex/codexCategoryConfig";
import type { CodexIdentityRecord } from "@/types/dataTypes";

export type CanonicalCodexIdentityRoute = {
    category: string;
    entry: string;
};

export function getCanonicalCodexIdentityRoute(
    identity: Pick<CodexIdentityRecord, "entryKey" | "routeKind">
): CanonicalCodexIdentityRoute | null {
    const category = normalizeCodexKind(identity.routeKind);
    const entry = identity.entryKey.trim();
    if (!category || !entry) return null;

    return { category, entry };
}
