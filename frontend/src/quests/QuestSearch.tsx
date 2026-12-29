import { useLocation, useNavigate } from "react-router-dom";
import { changed, filteredStep } from "@/app/useAddress";
import { SearchBox } from "@/parts/Toolbar";
import type { QuestState } from "./addresses";

/** Looks in every quest and event for the words that a player sees in the game. */
export function QuestSearch() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  return (
    <SearchBox
      label="Search quests and events"
      example="Search quests: a name, a choice, a sentence"
      short="Search quests"
      value={new URLSearchParams(search).get("q") ?? ""}
      onChange={(q) => {
        // The keyboard stays in the box. Only who leaves a quest for the search has a way back to it.
        const isList = pathname === "/quests";
        const step = filteredStep(isList ? state : null);
        navigate(changed(isList ? pathname + search : "/quests", { q }), {
          ...step,
          state: { ...step.state, stays: true } satisfies Partial<QuestState>,
        });
      }}
    />
  );
}
