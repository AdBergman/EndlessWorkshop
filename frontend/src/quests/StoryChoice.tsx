import { useNavigate } from "react-router-dom";
import type { Named } from "@/game/named";
import { Choice } from "@/parts/Toolbar";
import { storyAddress, type StoryState } from "./addresses";

/** Whose quests one sees: the story of a faction, or everything. */
export function StoryChoice({ factions, chosen }: { factions: Named[]; chosen?: Named }) {
  const navigate = useNavigate();
  return (
    <Choice
      label="Faction"
      all="All factions"
      options={factions.map(({ key, name }) => ({ value: key, name }))}
      value={chosen?.key ?? ""}
      onChange={(key) => {
        const faction = factions.find((one) => one.key === key);
        if (faction) navigate(storyAddress(faction), { state: { faction } satisfies StoryState });
        else navigate("/quests");
      }}
    />
  );
}
