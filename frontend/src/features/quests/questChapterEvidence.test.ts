import { describe, expect, it } from "vitest";
import { applyQuestChapterEvidence, questChapterAvailability } from "./questChapterEvidence";
import { buildQuestPathFlow, findDetailProgression, selectionForChoice } from "./questPathFlow";
import {
    nextProgressionChapterLocation,
    progressionLocationOutsideCurrentChapterForKeys,
} from "./questPathProgression";
import {
    branchedChapterEntries,
    branchedChapterEvidence,
    foldedChapterProgression,
} from "./testUtils/questChapterEvidenceFixtures";

function applied(evidence: Record<string, unknown> = branchedChapterEvidence) {
    const result = applyQuestChapterEvidence({
        entries: branchedChapterEntries,
        progression: foldedChapterProgression(),
        evidence,
    });
    const entriesByKey = Object.fromEntries(result.entries.map((entry) => [entry.entryKey, entry]));
    return {
        ...result,
        entriesByKey,
        chapterOf: (entryKey: string) => findDetailProgression(result.progression, entriesByKey[entryKey], entryKey)!,
    };
}

describe("applyQuestChapterEvidence", () => {
    it("backs every chapter variant with its own quest and title", () => {
        const { chapterOf } = applied();

        for (const [entryKey, title] of [
            ["Quest_Start", "Stirrings"],
            ["Quest_Accord", "A Fruitful Alliance"],
            ["Quest_Distrust", "The Way of Distrust"],
            ["Quest_DistrustEnd", "Alone"],
        ]) {
            const { chapter } = chapterOf(entryKey);
            expect(chapter.title).toBe(title);
            expect(chapter.steps.map((step) => step.detailEntryKey)).toEqual([entryKey]);
        }
    });

    it("tells ordinary chapters from those behind a failure and those nothing leads to", () => {
        const { chapterOf } = applied();

        expect(questChapterAvailability(chapterOf("Quest_Distrust").chapter)).toBe("reachable");
        expect(questChapterAvailability(chapterOf("Quest_Defeat").chapter)).toBe("after_failure");
        expect(questChapterAvailability(chapterOf("Quest_Retired").chapter)).toBe("not_reachable");
    });

    it("keeps an unreachable chapter for its direct link, outside the real questline", () => {
        const { chapterOf } = applied();

        expect(chapterOf("Quest_Retired").chapter.steps[0].detailEntryKey).toBe("Quest_Retired");
        expect(chapterOf("Quest_Retired").questline).not.toBe(chapterOf("Quest_Start").questline);
    });

    it("takes the faction of reached quests from the root instead of a version name", () => {
        const { entriesByKey } = applied();

        expect(entriesByKey.Quest_Start.navigation).toMatchObject({ factionKey: "Faction_Kin", factionName: "Kin" });
        expect(entriesByKey.Quest_Retired.navigation.factionKey).toBe("Faction_Kin02");
    });

    it("changes nothing when the export has no evidence", () => {
        const { entries, progression } = applied({});

        expect(entries).toBe(branchedChapterEntries);
        expect(progression).toEqual(foldedChapterProgression());
    });

    it("continues a chosen path into its own variant of the next chapter", () => {
        const { chapterOf, entriesByKey, progression } = applied();
        const start = chapterOf("Quest_Start");
        const reachedBy = (label: string) => {
            const first = buildQuestPathFlow(start, entriesByKey, [], progression, { focusedStepIndex: 0, showRawHiddenRows: false });
            const step = first.renderedSteps[0];
            const choice = step.choices.find((candidate) => candidate.label === label)!;
            const path = [selectionForChoice(step.step.stepKey, choice)];
            return buildQuestPathFlow(start, entriesByKey, path, progression, { focusedStepIndex: 0, showRawHiddenRows: false })
                .reachedContinuationEntryKey;
        };

        expect(reachedBy("Accept")).toBe("Quest_Accord");
        expect(reachedBy("Refuse")).toBe("Quest_Distrust");
        expect(nextProgressionChapterLocation(chapterOf("Quest_Distrust"), progression)?.step.detailEntryKey)
            .toBe("Quest_DistrustEnd");
        expect(nextProgressionChapterLocation(start, progression)).toBeNull();
    });

    it("prefers the ordinary next chapter when a failure target is linked beside it", () => {
        const failureFirst = {
            ...branchedChapterEvidence,
            chapters: [...branchedChapterEvidence.chapters as unknown[]].reverse(),
        };
        const { chapterOf, entriesByKey, progression } = applied(failureFirst);

        expect(progressionLocationOutsideCurrentChapterForKeys(
            progression,
            chapterOf("Quest_Start"),
            ["Quest_Defeat", "Quest_Accord"],
            entriesByKey
        )?.step.detailEntryKey).toBe("Quest_Accord");
    });
});
