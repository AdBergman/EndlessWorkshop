import { render } from "@testing-library/react";
import type { Ref } from "@/game/types";
import { Who } from "./Givers";

const [reeds, lanterns, owls] = ["Reeds", "Lanterns", "Owls"].map((name): Ref => ({ kind: "majorFaction", key: name, name }));

it.each([
  ["", [reeds, lanterns, owls], [reeds, lanterns, owls]],
  [" (not for the Lanterns)", [reeds, owls], [reeds, lanterns, owls]],
  // The Owls have it, but here it is only about the others.
  [" (only for the Reeds)", [reeds, owls], [reeds, lanterns]],
  ["", [reeds, lanterns], [reeds, lanterns]],
])("says%s who has something, among those that it is about", (words, onlyFor, factions) => {
  render(<Who onlyFor={onlyFor} factions={factions} />);
  expect(document.body.textContent).toBe(words);
});
