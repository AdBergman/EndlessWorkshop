import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { majorFaction } from "@/game/answers/majorFaction";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/factions") return Response.json(factions);
    if (path === "/info") return Response.json(info);
    if (path === "/units") return Response.json(units);
    const key = path.split("/")[2];
    return Response.json({ ...majorFaction, ref: { ...majorFaction.ref, key } });
  });
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  await screen.findByRole("heading", { level: 1 });
  await act(async () => undefined);
  return router;
}

const page = () => within(screen.getByRole("main"));
const press = (name: string | RegExp) => act(async () => userEvent.click(page().getByRole("link", { name })));
const headings = (level: number) => page().getAllByRole("heading", { level }).map((one) => one.textContent?.trim());

describe("all factions at a glance", () => {
  it("has one link for each, by how hard they are, and the table one press away", async () => {
    const router = await openAt("/factions");
    expect(headings(2)).toEqual(["Mild", "Hard"]);
    expect(page().getByRole("link", { name: /^Lantern Guild\s*Neighbours\s*Turns copper into light\.$/ })).toHaveAttribute("href", "/factions/Faction_Lantern");
    await press("As a table");
    expect(page().getByRole("table", { name: "Major factions" })).toBeInTheDocument();
    await press("Overview");
    expect(router.state.location.search).toBe("");
  });

  it("is the table for an older address with an order", async () => {
    await openAt("/factions?sort=name");
    expect(page().getByRole("table", { name: "Major factions" })).toBeInTheDocument();
  });
});

describe("a faction part by part", () => {
  it("begins with what it is and a way into each part", async () => {
    const router = await openAt("/factions/Faction_Reed");
    expect(headings(2)).toEqual(expect.arrayContaining(["Playstyle", "Start", "Unique", "Story"]));
    expect(page().queryByText("“Must you?”")).not.toBeInTheDocument();
    await press("Story");
    expect(router.state.location.hash).toBe("#story");
    expect(headings(2)).toEqual(["Story"]);
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    await act(() => router.navigate(-1));
    expect(headings(2)).toContain("Unique");
  });

  it.each([
    ["cannot-have", "Unique"],
    ["affinity", "Unique"],
    ["actions", "Unique"],
    ["lore", "Story"],
  ])("opens the part that a link leads into: %s", async (place, part) => {
    await openAt(`/factions/Faction_Reed#${place}`);
    expect(headings(2)).toContain(part);
    expect(document.activeElement).toBe(document.getElementById(place));
  });

  it("shows the overview for a place that it does not have", async () => {
    await openAt("/factions/Faction_Reed#nothing");
    expect(headings(2)).toContain("Unique");
  });

  it("goes to the same part of another faction", async () => {
    const router = await openAt("/factions/Faction_Reed#cannot-have");
    await press("Lantern Guild");
    expect(router.state.location.pathname + router.state.location.hash).toBe("/factions/Faction_Lantern#systems");
  });

  it("shows everything on one page, at the part that was open", async () => {
    await openAt("/factions/Faction_Reed#story");
    await press("Show everything");
    expect(headings(2)).toEqual(expect.arrayContaining(["Playstyle", "Unique", "Story"]));
    expect(screen.getByRole("heading", { name: "Story" })).toHaveFocus();
  });
});
