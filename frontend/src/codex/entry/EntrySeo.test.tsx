import { render } from "@testing-library/react";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { thingAction } from "@/game/answers/thingAction";
import { thingAskedFor } from "@/game/answers/thingAskedFor";
import { thingCouncil } from "@/game/answers/thingCouncil";
import { thingPopulation } from "@/game/answers/thingPopulation";
import { thingStatus } from "@/game/answers/thingStatus";
import { thingTerm } from "@/game/answers/thingTerm";
import { thingTrait } from "@/game/answers/thingTrait";
import { EntrySeo } from "./EntrySeo";

/** The server writes the same words for the same entries into the page that it sends: SitePagesTest.java. */
describe("the head of an entry", () => {
  it.each([
    [thingTerm, "Copper explained", "Swept up by every wick."],
    [thingStatus, "Dazzled · Status", "While dazzled: -2 Range."],
    [thingTrait, "Sweet Talk · Trait", publicRouteSeo.codex.description],
    [thingAction, "Hush · Faction action", "Everybody is quiet."],
    [thingCouncil, "Oil for All · Council effect", "+5 Warm Nights. +3 Copper on Reed Torch. -10% Soup consumption."],
    [thingPopulation, "Night Owls · Population", "+2 Songs."],
    [thingAskedFor, "Dazzled, badly · Status", publicRouteSeo.codex.description],
  ])("has its name, what it does and its own address: $ref.name", (thing, title, description) => {
    render(<EntrySeo thing={thing} />);
    expect(document.title).toBe(`${title} | Endless Legend 2`);
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute("content", description);
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://endlessworkshop.dev/codex?view=entry&entry=${thing.ref.key}`,
    );
  });
});
