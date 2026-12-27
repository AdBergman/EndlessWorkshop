import type {
    QuestExplorerEntry,
    QuestExplorerProgression,
    QuestProgressionChapter,
    QuestProgressionQuestline,
    QuestProgressionStep,
} from "@/types/questTypes";

/**
 * The server's progression folds every version and every variant of a chapter into one chapter and
 * backs all of its steps with a single quest, so "The Way of Distrust" showed the text of
 * "A Fruitful Alliance". The export also carries `chapterRootEvidence`: which quest starts each
 * faction's story and which quests make up each published chapter, both read directly from the game.
 * This module uses that evidence and the explicit links to give each chapter its own quest again and
 * to tell which chapters the game can reach. Without evidence it changes nothing, and it never reads
 * meaning from keys or titles.
 */
export type QuestChapterAvailability = "reachable" | "after_failure" | "not_reachable";

type EvidencedChapter = QuestProgressionChapter & { availability?: QuestChapterAvailability };

type ChapterRow = {
    order: number;
    title: string;
    ownerEntryKey: string;
    entryKeys: Set<string>;
};

type FactionRoot = {
    entryKey: string;
    factionKeys: string[];
};

type EntryLinks = {
    onward: string[];
    failure: string[];
};

export function questChapterAvailability(chapter: QuestProgressionChapter): QuestChapterAvailability {
    return (chapter as EvidencedChapter).availability ?? "reachable";
}

export function applyQuestChapterEvidence({
    entries,
    progression,
    evidence,
}: {
    entries: QuestExplorerEntry[];
    progression: QuestExplorerProgression | null;
    evidence: Record<string, unknown>;
}): { entries: QuestExplorerEntry[]; progression: QuestExplorerProgression | null } {
    if (!progression) return { entries, progression };

    const entryKeyByIdentity = entryKeysByIdentity(entries);
    const factionRoots = rootRows(evidence.majorFactionRoots, "majorFactionRootQuestForFactionKeys", entryKeyByIdentity);
    const chapterRows = chapterEvidenceRows(evidence.chapters, entryKeyByIdentity);
    if (factionRoots.length === 0 || chapterRows.length === 0) return { entries, progression };

    const entriesByKey = new Map(entries.map((entry) => [entry.entryKey, entry]));
    const availability = availabilityFromRoots(
        [...factionRoots, ...rootRows(evidence.scenarioRootSlots, null, entryKeyByIdentity)].map((root) => root.entryKey),
        entriesByKey,
        entryKeyByIdentity
    );
    const factionKeyByEntryKey = new Map<string, string>();
    const questlines: QuestProgressionQuestline[] = [];
    const unreachableQuestlines: QuestProgressionQuestline[] = [];

    for (const questline of progression.questlines) {
        const questlineEntryKeys = new Set(questline.chapters.flatMap((chapter) => chapter.steps.flatMap(stepEntryKeys)));
        const root = factionRoots.find((candidate) => questlineEntryKeys.has(candidate.entryKey));
        if (!root) {
            questlines.push(questline);
            continue;
        }

        const chapters = questline.chapters.flatMap((chapter) => (
            separateChapters(chapter, chapterRows, entriesByKey, entryKeyByIdentity, availability)
        ));
        const unreachableChapters = chapters.filter((chapter) => chapter.availability === "not_reachable");
        questlines.push({
            ...questline,
            chapters: chapters.filter((chapter) => chapter.availability !== "not_reachable"),
        });
        if (unreachableChapters.length > 0) {
            // Kept for direct links, apart from the real story so nothing continues into them.
            unreachableQuestlines.push({
                ...questline,
                questLineKey: `${questline.questLineFamilyKey ?? questline.questLineKey ?? "questline"}:not-reachable`,
                questLineFamilyKey: null,
                chapters: unreachableChapters,
            });
        }

        const factionKey = root.factionKeys[0];
        if (!factionKey) continue;
        for (const entryKey of questlineEntryKeys) {
            if (availability.has(entryKey)) factionKeyByEntryKey.set(entryKey, factionKey);
        }
    }

    return {
        entries: entriesWithRootFaction(entries, factionKeyByEntryKey),
        progression: { ...progression, questlines: [...questlines, ...unreachableQuestlines] },
    };
}

function separateChapters(
    chapter: QuestProgressionChapter,
    chapterRows: ChapterRow[],
    entriesByKey: Map<string, QuestExplorerEntry>,
    entryKeyByIdentity: Map<string, string>,
    availability: Map<string, QuestChapterAvailability>
): EvidencedChapter[] {
    const chapterEntryKeys = new Set(chapter.steps.flatMap(stepEntryKeys));
    const rows = chapterRows.filter((row) => (
        chapterEntryKeys.has(row.ownerEntryKey)
        && (chapter.chapterOrder == null || row.order === chapter.chapterOrder)
    ));
    if (rows.length === 0) return [chapter];

    const rowForEntry = (entryKey: string): ChapterRow => {
        const visited = new Set<string>();
        const pending = [entryKey];
        while (pending.length > 0) {
            const key = pending.shift()!;
            if (visited.has(key)) continue;
            visited.add(key);
            const row = rows.find((candidate) => candidate.entryKeys.has(key));
            if (row) return row;
            const navigation = entriesByKey.get(key)?.navigation;
            [navigation?.branchGroupKey, ...(navigation?.previousEntryKeys ?? [])].forEach((identity) => {
                const linkedKey = identity ? entryKeyByIdentity.get(identity) : null;
                if (linkedKey && chapterEntryKeys.has(linkedKey)) pending.push(linkedKey);
            });
        }
        return rows[0];
    };
    const rowByEntryKey = new Map([...chapterEntryKeys].map((entryKey) => [entryKey, rowForEntry(entryKey)]));

    return rows.map((row) => ({
        ...chapter,
        title: rows.length > 1 ? row.title || chapter.title : chapter.title,
        steps: chapter.steps
            .filter((step) => stepEntryKeys(step).includes(row.ownerEntryKey))
            .map((step) => stepForChapterRow(step, row, rowByEntryKey, entriesByKey)),
        availability: availability.get(row.ownerEntryKey) ?? "not_reachable",
    }));
}

function stepForChapterRow(
    step: QuestProgressionStep,
    row: ChapterRow,
    rowByEntryKey: Map<string, ChapterRow>,
    entriesByKey: Map<string, QuestExplorerEntry>
): QuestProgressionStep {
    const belongsToRow = (entryKey: string) => rowByEntryKey.get(entryKey) === row;
    const rowIdentities = new Set(
        stepEntryKeys(step).filter(belongsToRow).flatMap((entryKey) => [entryKey, ...(entriesByKey.get(entryKey)?.aliases ?? [])])
    );
    const keepsServerQuest = step.detailEntryKey === row.ownerEntryKey;

    return {
        ...step,
        stepKey: keepsServerQuest ? step.stepKey : `${step.stepKey}:${row.ownerEntryKey}`,
        title: keepsServerQuest ? step.title : entriesByKey.get(row.ownerEntryKey)?.title || step.title,
        detailEntryKey: row.ownerEntryKey,
        sourceEntryKeys: step.sourceEntryKeys.filter(belongsToRow),
        aliasEntryKeys: step.aliasEntryKeys.filter((alias) => rowIdentities.has(alias)),
        variants: step.variants.filter((variant) => belongsToRow(variant.entryKey)),
    };
}

function availabilityFromRoots(
    rootEntryKeys: string[],
    entriesByKey: Map<string, QuestExplorerEntry>,
    entryKeyByIdentity: Map<string, string>
): Map<string, QuestChapterAvailability> {
    const availability = new Map<string, QuestChapterAvailability>();
    const linkedEntryKeys = (keys: string[]) => keys
        .map((key) => entryKeyByIdentity.get(key))
        .filter((key): key is string => Boolean(key));
    const follow = (startKeys: string[], value: QuestChapterAvailability) => {
        const pending = [...startKeys];
        while (pending.length > 0) {
            const key = pending.pop()!;
            const entry = entriesByKey.get(key);
            if (!entry || availability.has(key)) continue;
            availability.set(key, value);
            pending.push(...linkedEntryKeys(entryLinks(entry).onward));
        }
    };

    follow(rootEntryKeys, "reachable");
    // A quest behind a failure can itself fail onward, so repeat until nothing new is reached.
    let knownCount = -1;
    while (availability.size !== knownCount) {
        knownCount = availability.size;
        follow(
            [...availability.keys()].flatMap((key) => linkedEntryKeys(entryLinks(entriesByKey.get(key)!).failure)),
            "after_failure"
        );
    }

    return availability;
}

function entryLinks(entry: QuestExplorerEntry): EntryLinks {
    const owners = [entry.navigation, ...entry.branches];
    return {
        // The export repeats a failure target under nextEntryKeys, so the failure list decides.
        onward: owners.flatMap((owner) => (
            [...owner.nextEntryKeys, ...owner.convergesIntoEntryKeys].filter((key) => !owner.failureEntryKeys.includes(key))
        )),
        failure: owners.flatMap((owner) => owner.failureEntryKeys),
    };
}

function entriesWithRootFaction(
    entries: QuestExplorerEntry[],
    factionKeyByEntryKey: Map<string, string>
): QuestExplorerEntry[] {
    const factionNames = new Map<string, string>();
    for (const { navigation } of entries) {
        if (navigation.factionKey && navigation.factionName && !factionNames.has(navigation.factionKey)) {
            factionNames.set(navigation.factionKey, navigation.factionName);
        }
    }

    return entries.map((entry) => {
        const factionKey = factionKeyByEntryKey.get(entry.entryKey);
        if (!factionKey || entry.navigation.factionKey === factionKey) return entry;
        return {
            ...entry,
            navigation: {
                ...entry.navigation,
                factionKey,
                factionName: factionNames.get(factionKey) ?? entry.navigation.questLineName,
            },
        };
    });
}

function stepEntryKeys(step: QuestProgressionStep): string[] {
    return [step.detailEntryKey, ...step.sourceEntryKeys, ...step.variants.map((variant) => variant.entryKey)];
}

function entryKeysByIdentity(entries: QuestExplorerEntry[]): Map<string, string> {
    const byIdentity = new Map(entries.map((entry) => [entry.entryKey, entry.entryKey]));
    for (const entry of entries) {
        for (const alias of entry.aliases) {
            if (!byIdentity.has(alias)) byIdentity.set(alias, entry.entryKey);
        }
    }
    return byIdentity;
}

function rootRows(
    value: unknown,
    factionField: string | null,
    entryKeyByIdentity: Map<string, string>
): FactionRoot[] {
    return records(value).flatMap((row) => {
        const entryKey = resolvedKeys([row.questKey], entryKeyByIdentity)[0]
            ?? resolvedKeys(row.questExplorerEntryKeys, entryKeyByIdentity)[0];
        return entryKey ? [{ entryKey, factionKeys: factionField ? strings(row[factionField]) : [] }] : [];
    });
}

function chapterEvidenceRows(value: unknown, entryKeyByIdentity: Map<string, string>): ChapterRow[] {
    return records(value).flatMap((row) => {
        const entryKeys = resolvedKeys(row.questExplorerEntryKeys, entryKeyByIdentity);
        if (entryKeys.length === 0 || typeof row.chapterNumber !== "number") return [];
        return [{
            order: row.chapterNumber,
            title: typeof row.publicChapterTitle === "string" ? row.publicChapterTitle.trim() : "",
            ownerEntryKey: entryKeys[0],
            entryKeys: new Set(entryKeys),
        }];
    });
}

function resolvedKeys(value: unknown, entryKeyByIdentity: Map<string, string>): string[] {
    return strings(value).flatMap((key) => entryKeyByIdentity.get(key) ?? []);
}

function records(value: unknown): Record<string, unknown>[] {
    return Array.isArray(value)
        ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        : [];
}

function strings(value: unknown): string[] {
    return Array.isArray(value)
        ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
}
