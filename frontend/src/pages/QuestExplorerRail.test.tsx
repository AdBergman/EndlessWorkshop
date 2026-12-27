import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { QuestRailGroup } from "@/features/quests/questRail";
import { mixedPayload } from "@/features/quests/testUtils/questExplorerPageFixtures";
import { QuestList } from "./QuestExplorerRail";

const minorQuest = mixedPayload.entries.find((entry) => entry.entryKey === "Quest_Minor")!;

function railItem(entryKey: string, owner: string): QuestRailGroup["items"][number] {
    return {
        key: entryKey,
        entry: {
            ...minorQuest,
            entryKey,
            navigation: { ...minorQuest.navigation, factionName: owner, questLineName: owner },
        },
        progression: null,
        title: entryKey,
        chapterLabel: owner,
        metaLabel: "1 step",
        selectionEntryKeys: [entryKey],
        order: 0,
    };
}

function renderGroup(items: QuestRailGroup["items"], key = "minorFaction") {
    const group: QuestRailGroup = { key, title: "Ametrine", subtitle: null, order: 0, items };
    render(<QuestList groups={[group]} selectedRailEntryKey={null} onSelectEntry={vi.fn()} />);
    return document.querySelector(".questExplorer-listGroupLabel");
}

describe("QuestList group heading", () => {
    it("names the scope when the quests belong to different factions", () => {
        const heading = renderGroup([railItem("Quest_A", "Ametrine"), railItem("Quest_B", "Blackhammers")]);

        expect(heading).toHaveTextContent("Minor Faction Quests");
        expect(heading).not.toHaveTextContent("Ametrine");
        expect(screen.getByText("Blackhammers")).toBeInTheDocument();
    });

    it("names the faction when all the quests are its own", () => {
        expect(renderGroup([railItem("Quest_A", "Ametrine"), railItem("Quest_B", "Ametrine")])).toHaveTextContent("Ametrine");
    });

    it("keeps the faction's name when its own quests spell it differently", () => {
        const heading = renderGroup([railItem("Quest_A", "Kin of Sheredyn"), railItem("Quest_B", "Kin")], "faction");

        expect(heading).toHaveTextContent("Kin of Sheredyn");
    });
});
