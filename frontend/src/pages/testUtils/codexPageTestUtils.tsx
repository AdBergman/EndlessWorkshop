import { useLocation, useNavigate } from "react-router-dom";
import {
    buildCodexIdentityIndexes,
    buildEntriesByKey,
    buildEntriesByKindKey,
    codexIdentityFromEntry,
} from "@/lib/codex/codexRefs";
import { useCodexStore } from "@/stores/codexStore";
import type { CodexEntry } from "@/types/dataTypes";

export function LocationProbe() {
    const location = useLocation();

    return <div data-testid="location-probe">{`${location.pathname}${location.search}`}</div>;
}

export function BackButton() {
    const navigate = useNavigate();

    return <button type="button" onClick={() => navigate(-1)}>Back</button>;
}

function entriesByKind(entries: CodexEntry[]): Record<string, CodexEntry[]> {
    return entries.reduce<Record<string, CodexEntry[]>>((acc, entry) => {
        const kind = entry.exportKind.trim().toLowerCase();
        acc[kind] = [...(acc[kind] ?? []), entry];
        return acc;
    }, {});
}

export const defaultCodexEntries: CodexEntry[] = [
    {
        exportKind: "naturalwonders",
        entryKey: "NaturalWonder_SunkenArch",
        displayName: "[DustColored] Sunken Arch",
        descriptionLines: ["A gate that the sea took."],
        referenceKeys: ["Improvement_AuricCoral"],
    },
    {
        exportKind: "naturalwonders",
        entryKey: "NaturalWonder_SingingDunes",
        displayName: "Singing Dunes",
        descriptionLines: ["They hum at night."],
        referenceKeys: [],
    },
    {
        exportKind: "improvements",
        entryKey: "Improvement_AuricCoral",
        displayName: "[LuxuryResource01] Auric Coral",
        descriptionLines: ["Rare sea harvest."],
        referenceKeys: [],
    },
];

export function seedDefaultCodexStore(entries: CodexEntry[] = defaultCodexEntries) {
    const identities = entries.map(codexIdentityFromEntry);
    useCodexStore.setState({
        identities,
        ...buildCodexIdentityIndexes(identities),
        identityLoaded: true,
        identityLoading: false,
        identityError: null,
        entries,
        entriesByKey: buildEntriesByKey(entries),
        entriesByKind: entriesByKind(entries),
        entriesByKindKey: buildEntriesByKindKey(entries),
        loading: false,
        error: null,
        fullLoaded: true,
    });
}
