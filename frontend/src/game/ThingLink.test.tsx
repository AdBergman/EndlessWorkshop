import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { hint } from "./answers/hint";
import { forgetAll } from "./load";
import { ThingLink } from "./ThingLink";
import type { Preview } from "./types";

beforeEach(forgetAll);
afterEach(() => vi.unstubAllGlobals());

/** What stands in the hint, line by line. */
async function hintOf(preview: Preview) {
  vi.stubGlobal("fetch", async () => Response.json(preview));
  render(
    <MemoryRouter>
      <ThingLink thing={preview.ref} />
    </MemoryRouter>,
  );
  await act(async () => screen.getByRole("link").focus());
  const box = await screen.findByRole("tooltip");
  await waitFor(() => expect(box).toHaveTextContent(preview.is));
  return [...box.querySelectorAll("strong, p, li")].map((line) => line.textContent);
}

it("says what a thing is, then what it does, then where it comes from", async () => {
  expect(await hintOf(hint)).toEqual(["Soup Kitchen", "Improvement, Era 1", "−1 Supper eaten", "+2 Songs", "Needs the technology Rope."]);
});

it("names the faction beside the kind, and nothing about what is not known", async () => {
  const faction = { kind: "majorFaction", key: "Faction_Lantern", name: "Lantern Guild" } as const;
  expect(await hintOf({ ref: hint.ref, is: "Unit, Torchbearer", faction, effects: [] })).toEqual(["Soup Kitchen", "Unit, Torchbearer · Lantern Guild"]);
});
