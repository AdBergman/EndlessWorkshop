import type { MajorFactionAnswer } from "@/game/factionTypes";
import { CannotHave } from "./CannotHave";
import { Explained, HowItPlays, Lore, StoryOf } from "./FactionTexts";
import type { Part } from "./parts";
import { StartsWith } from "./StartsWith";
import { Traits } from "./Traits";
import { isTechnologyFromTheStart } from "./words";

/** What the page of a faction shows, in its order. What a faction does not have is not here. */
export function partsOf(faction: MajorFactionAnswer): Part[] {
  const { howItPlays, cannotHave, playedByTheComputer } = faction;
  const traits = faction.traits.filter((trait) => !isTechnologyFromTheStart(trait));
  const closed = { id: "cannot-have", title: "Cannot have", count: cannotHave.count };
  return [
    { id: "plays", title: "How it plays", content: <HowItPlays cards={howItPlays} /> },
    { id: "start", title: "You start with", content: <StartsWith faction={faction} /> },
    {
      ...closed,
      content: <CannotHave heading={closed} cannotHave={cannotHave} />,
      hasOwnHeading: true,
      isEmpty: cannotHave.count + cannotHave.openedByPeoples.length === 0,
    },
    { id: "traits", title: "Traits", count: traits.length, content: <Traits traits={traits} /> },
    { id: "story", title: "Story", content: <StoryOf story={faction.story} /> },
    { id: "computer", title: "When the computer plays it", content: <Explained things={playedByTheComputer} /> },
    { id: "lore", title: "Lore", content: <Lore faction={faction} /> },
  ];
}
