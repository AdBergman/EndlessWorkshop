import type { QuestExplorerEntry, QuestExplorerProgression, QuestExplorerResponse } from "@/types/questTypes";
import { progressionQuestline, questEntry, testBranch } from "./questExplorerFixtures";

type ChapterQuestInput = {
    entryKey: string;
    title: string;
    chapter: number;
    text: string;
    next?: string[];
    failure?: string[];
    previous?: string[];
    branches?: QuestExplorerEntry["branches"];
    navigation?: Partial<QuestExplorerEntry["navigation"]>;
};

function chapterQuest({
    entryKey,
    title,
    chapter,
    text,
    next = [],
    failure = [],
    previous = [],
    branches = [],
    navigation = {},
}: ChapterQuestInput): QuestExplorerEntry {
    return questEntry({
        entryKey,
        title,
        summaryLines: [text],
        branches,
        loreView: {
            sections: [{
                sectionKey: `${entryKey}:start`,
                phase: "intro",
                choiceKey: null,
                stepIndex: null,
                objectiveKey: null,
                lines: [{ speakerLabel: null, role: "narrator", text }],
            }],
        },
        navigation: {
            chapter,
            chapterLabel: `Chapter ${chapter}`,
            chapterOrder: chapter,
            sequenceIndex: chapter,
            branchGroupKey: null,
            previousEntryKeys: previous,
            nextEntryKeys: next,
            failureEntryKeys: failure,
            ...navigation,
        },
    });
}

/** A fork into two chapter 2 variants, a chapter behind a failure, and a retired copy of chapter 1. */
export const branchedChapterEntries: QuestExplorerEntry[] = [
    chapterQuest({
        entryKey: "Quest_Retired",
        title: "Old Youth",
        chapter: 1,
        text: "The retired opening.",
        navigation: { factionKey: "Faction_Kin02", factionName: "Kin 02", sequenceIndex: 0 },
    }),
    chapterQuest({
        entryKey: "Quest_Start",
        title: "Stirrings",
        chapter: 1,
        text: "The real opening.",
        next: ["Quest_Accord", "Quest_Distrust", "Quest_Defeat"],
        failure: ["Quest_Defeat"],
        branches: [
            { ...testBranch("Branch_Accord", "Accept"), choiceKey: "Choice_Accept", sectionRole: "true_choice", nextEntryKeys: ["Quest_Accord"] },
            { ...testBranch("Branch_Distrust", "Refuse"), choiceKey: "Choice_Refuse", sectionRole: "true_choice", nextEntryKeys: ["Quest_Distrust"] },
        ],
        navigation: { factionKey: "Faction_Kin02", factionName: "Kin 02" },
    }),
    chapterQuest({
        entryKey: "Quest_Accord",
        title: "A Fruitful Alliance",
        chapter: 2,
        text: "The alliance holds.",
        next: ["Quest_AccordEnd"],
        previous: ["Quest_Start"],
    }),
    chapterQuest({
        entryKey: "Quest_Distrust",
        title: "The Way of Distrust",
        chapter: 2,
        text: "Nobody trusts the envoy.",
        next: ["Quest_DistrustEnd"],
        previous: ["Quest_Start"],
    }),
    chapterQuest({
        entryKey: "Quest_Defeat",
        title: "A Fruitful Alliance",
        chapter: 2,
        text: "The defeat is felt.",
        previous: ["Quest_Start"],
    }),
    chapterQuest({ entryKey: "Quest_AccordEnd", title: "Harmony", chapter: 3, text: "Harmony at last.", previous: ["Quest_Accord"] }),
    chapterQuest({ entryKey: "Quest_DistrustEnd", title: "Alone", chapter: 3, text: "The Kin stand alone.", previous: ["Quest_Distrust"] }),
];

/** The server folds every version of a chapter into one and backs it with a single quest. */
export function foldedChapterProgression(): QuestExplorerProgression {
    const chapters = [
        { order: 1, title: "Old Youth", entryKeys: ["Quest_Retired", "Quest_Start"] },
        { order: 2, title: "A Fruitful Alliance", entryKeys: ["Quest_Accord", "Quest_Distrust", "Quest_Defeat"] },
        { order: 3, title: "Harmony", entryKeys: ["Quest_AccordEnd", "Quest_DistrustEnd"] },
    ].map(({ order, title, entryKeys }) => progressionQuestline({
        chapterNumber: order,
        chapterOrder: order,
        title,
        steps: [{ stepNumber: 1, stepOrder: 1, title, detailEntryKey: entryKeys[0], variantEntryKeys: entryKeys.slice(1) }],
    }).chapters[0]);

    chapters.forEach((chapter) => chapter.steps[0].variants.forEach((variant) => {
        const { navigation } = branchedChapterEntries.find((entry) => entry.entryKey === variant.entryKey)!;
        variant.nextEntryKeys = navigation.nextEntryKeys;
    }));

    return { questlines: [{ ...progressionQuestline({ steps: [] }), chapters }], debugSummary: null };
}

export const branchedChapterEvidence: Record<string, unknown> = {
    majorFactionRoots: [{
        questKey: "Quest_Start",
        majorFactionRootQuestForFactionKeys: ["Faction_Kin"],
        questExplorerEntryKeys: ["Quest_Start"],
    }],
    chapters: branchedChapterEntries.map((entry) => ({
        chapterKey: `Chapter_${entry.entryKey}`,
        chapterNumber: entry.navigation.chapterOrder,
        publicChapterTitle: entry.title,
        orderedQuestKeys: [entry.entryKey],
        questExplorerEntryKeys: [entry.entryKey],
    })),
};

export const branchedChapterPayload: QuestExplorerResponse = {
    gameVersion: "0.80",
    exporterVersion: "0.1.0",
    exportedAtUtc: "now",
    exportKind: "quest_explorer",
    schemaVersion: "quest_explorer.v3",
    chapterRootEvidence: branchedChapterEvidence,
    entries: branchedChapterEntries,
    progression: foldedChapterProgression(),
};
