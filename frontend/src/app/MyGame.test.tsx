import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { info } from "@/game/answers/info";
import { technologies } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import { AppRoutes } from "./App";

const answers = vi.fn<(path: string) => Response>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  answers.mockReset().mockImplementation((path) => Response.json(path === "/api/game/info" ? info : units));
  vi.stubGlobal("fetch", async (path: string) => answers(path));
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  await screen.findByRole("heading", { level: 1 });
  return router;
}

const keepGame = (game: unknown) => localStorage.setItem("myGame", JSON.stringify(game));
/** As for a reader who has left them open. */
const openFilters = () => localStorage.setItem("filtersOpen", "true");
const kept = () => JSON.parse(localStorage.getItem("myGame") ?? "null");
const lantern = { key: "Faction_Lantern", name: "Lantern Guild" };

const press = (target: Element) => act(async () => userEvent.click(target));
const header = () => within(screen.getByRole("banner"));
const headerButton = () => header().getByRole("button", { name: /^My faction/ });
const panel = () => within(screen.getByRole("region", { name: "My faction" }));
/** Each choice closes the panel. */
const choose = async (name: string) => {
  if (headerButton().getAttribute("aria-expanded") === "false") await press(headerButton());
  await press(panel().getByRole("button", { name }));
  expect(headerButton()).toHaveAttribute("aria-expanded", "false");
};
const unitsLink = () => header().getByRole("link", { name: "Units" });

describe("My game", () => {
  it("says first which pages it changes, and has the Era before the factions", async () => {
    await openAt("/units");
    await press(headerButton());
    expect(panel().getByText("Units, Heroes, Tech, Cities and Quests open with it")).toBeVisible();
    expect(panel().getAllByRole("group").map((one) => one.getAttribute("aria-label"))).toEqual(["My Era", "My faction"]);
  });

  it("changes the page at once, step by step", async () => {
    const router = await openAt("/units");
    expect(headerButton()).toHaveTextContent("My faction");

    await choose("Lantern Guild");
    expect(headerButton()).toHaveFocus();
    await choose("Era 1");
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&era=1");
    expect(headerButton()).toHaveAccessibleName("My faction: Lantern Guild, Era 1");
    expect(headerButton()).toHaveTextContent("Lantern GuildEra 1");
    expect(kept()).toEqual({ faction: lantern, era: 1 });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("2 units of the Lantern Guild");

    // Back undoes the filter of the page. What the reader plays stays.
    await act(async () => router.navigate(-1));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern");
    expect(kept()).toEqual({ faction: lantern, era: 1 });
  });

  it("can be chosen at once by whoever comes from a page without a script", async () => {
    await openAt("/units#my-game");
    expect(headerButton()).toHaveAttribute("aria-expanded", "true");
    await choose("Lantern Guild");
    expect(kept()).toEqual({ faction: lantern });
  });

  it("says when the browser could not save it, until it can", async () => {
    await openAt("/units");
    await press(headerButton());
    const full = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await choose("Era 1");
    expect(screen.getByRole("alert")).toHaveTextContent("Your browser could not save your last changes.");
    expect(headerButton()).toHaveTextContent("Era 1");

    full.mockRestore();
    await choose("Lantern Guild");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(kept()).toEqual({ faction: lantern, era: 1 });
  });

  it("writes its filters into the link to Units and into the first page of the site", async () => {
    keepGame({ faction: lantern, era: 2 });
    const router = await openAt("/");
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&era=2");
    expect(unitsLink()).toHaveAttribute("href", "/units?faction=Faction_Lantern&era=2");
  });

  it("opens Technologies at its top, and moves to an Era that is chosen there without hiding the others", async () => {
    answers.mockImplementation((path) => Response.json({ "/api/game/info": info, "/api/game/units": units }[path] ?? technologies));
    keepGame({ faction: lantern, era: 2 });
    const router = await openAt("/units");
    const link = header().getByRole("link", { name: "Tech" });
    expect(link).toHaveAttribute("href", "/tech?faction=Faction_Lantern");
    await press(link);
    await screen.findByRole("heading", { name: /^\d+ technologies$/ });
    await choose("Era 3");
    expect(router.state.location.search + router.state.location.hash).toBe("?faction=Faction_Lantern#era-3");
    expect(within(screen.getByRole("table")).getByRole("button", { name: "Rope", expanded: false })).toBeInTheDocument();
    // The keyboard goes on there as well.
    expect(document.activeElement).toHaveTextContent(/^Era 3/);
  });

  it("never changes an address that somebody opened", async () => {
    keepGame({ faction: lantern, era: 2 });
    const router = await openAt("/units");
    expect(router.state.location.search).toBe("");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("All 5 units");
  });

  it("is where a plan begins for somebody who has not chosen yet", async () => {
    answers.mockImplementation((path) => Response.json({ "/api/game/info": info, "/api/game/units": units }[path] ?? technologies));
    const router = await openAt("/tech");
    await press(screen.getByRole("button", { name: "Choose a faction to plan" }));
    expect(headerButton()).toHaveAttribute("aria-expanded", "true");
    await choose("Lantern Guild");
    expect(router.state.location.search).toBe("?faction=Faction_Lantern");
    expect(screen.queryByRole("button", { name: "Choose a faction to plan" })).not.toBeInTheDocument();
  });

  it("translates an old address as for everybody else, and offers the way back to My game", async () => {
    keepGame({ faction: lantern, era: 2 });
    openFilters();
    const router = await openAt("/units?faction=reed");
    expect(router.state.location.search).toBe("?faction=Faction_Reed");
    const main = within(screen.getByRole("main"));
    await press(main.getByRole("button", { name: "My faction" }));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&era=2");
    expect(main.queryByRole("button", { name: "My faction" })).not.toBeInTheDocument();
    expect(main.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("does not follow what a reader looks at", async () => {
    keepGame({ faction: lantern });
    openFilters();
    await openAt("/units?faction=Faction_Lantern");
    await press(within(screen.getByRole("group", { name: "Faction" })).getByRole("button", { name: /^Reed Folk/ }));
    expect(kept()).toEqual({ faction: lantern });
    expect(headerButton()).toHaveTextContent("Lantern Guild");
  });

  it("clears only the filters that are still its own", async () => {
    keepGame({ faction: lantern, era: 2 });
    const router = await openAt("/units?faction=Faction_Reed&era=2&class=Class_Torch");
    await choose("Clear");
    expect(kept()).toEqual({});
    expect(headerButton()).toHaveFocus();
    expect(router.state.location.search).toBe("?faction=Faction_Reed&class=Class_Torch");
  });

  it("shows the page of any faction with one press, of all, and of the minor ones, which nobody plays", async () => {
    keepGame({ faction: lantern });
    const router = await openAt("/units?class=Class_Torch");
    const pageAfter = async (name: string) => {
      await choose(name);
      return router.state.location.search;
    };
    expect(await pageAfter("Minor factions")).toBe("?class=Class_Torch&faction=minor");
    await press(headerButton());
    expect(panel().getByRole("button", { name: "Minor factions" })).toHaveAttribute("aria-pressed", "true");
    expect(kept()).toEqual({ faction: lantern });
    // Chosen before, and the page follows all the same.
    expect(await pageAfter("Lantern Guild")).toBe("?class=Class_Torch&faction=Faction_Lantern");
    expect(await pageAfter("All")).toBe("?class=Class_Torch");
    expect(kept()).toEqual({});
    await press(headerButton());
    expect(panel().getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  });

  it("offers the minor factions only where a page has something of theirs", async () => {
    answers.mockImplementation((path) => Response.json(path === "/api/game/info" ? info : technologies));
    await openAt("/tech");
    await press(headerButton());
    expect(panel().getByRole("button", { name: "All" })).toBeInTheDocument();
    expect(panel().queryByRole("button", { name: "Minor factions" })).not.toBeInTheDocument();
  });

  it("stays when a page is reset", async () => {
    keepGame({ faction: lantern, era: 2 });
    openFilters();
    const router = await openAt("/units?faction=Faction_Lantern&era=2");
    await press(screen.getByRole("button", { name: "Take all filters off" }));
    expect(router.state.location.search).toBe("");
    expect(kept()).toEqual({ faction: lantern, era: 2 });
  });

  it("is set and left with the keyboard alone", async () => {
    await openAt("/units?open=Unit_Spark");
    headerButton().focus();
    await act(async () => userEvent.keyboard("{Enter}"));
    await act(async () => userEvent.tab());
    expect(panel().getByRole("button", { name: "Clear" })).toHaveFocus();
    // Past the Eras.
    for (const _ of panel().getAllByRole("button", { name: /^Era/ })) await act(async () => userEvent.tab());
    await act(async () => userEvent.tab());
    expect(panel().getByRole("button", { name: "Lantern Guild" })).toHaveFocus();
    await act(async () => userEvent.keyboard(" "));
    expect(headerButton()).toHaveTextContent("Lantern Guild");
    expect(headerButton()).toHaveFocus();
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(panel().getByRole("button", { name: "Lantern Guild" })).toHaveAttribute("aria-pressed", "true");
    // One Escape closes the panel, and not the details as well.
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(screen.queryByRole("region", { name: "My faction" })).not.toBeInTheDocument();
    expect(headerButton()).toHaveFocus();
    expect(screen.getByRole("region", { name: "Unit details" })).toBeInTheDocument();
  });

  it("closes with a press outside, which does not open the row under it", async () => {
    await openAt("/units");
    await press(headerButton());
    const row = () => screen.getByRole("button", { name: "Spark" });
    await press(row());
    expect(headerButton()).toHaveAttribute("aria-expanded", "false");
    expect(row()).toHaveAttribute("aria-expanded", "false");
    await press(row());
    expect(row()).toHaveAttribute("aria-expanded", "true");
    // The other buttons of the bar work at once.
    await press(headerButton());
    await press(header().getByRole("button", { name: "Menu" }));
    expect(header().getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "true");
  });

  it("forgets a faction that is gone from the game, and takes over a new name", async () => {
    keepGame({ faction: { key: "Faction_Gone", name: "Gone" }, era: 2 });
    await openAt("/units");
    await press(headerButton());
    expect(kept()).toEqual({ era: 2 });
    expect(headerButton()).toHaveTextContent(/^Era 2$/);
  });

  it("follows what another tab chooses, without moving the page", async () => {
    keepGame({ era: 1 });
    const router = await openAt("/units?era=1");
    keepGame({ faction: lantern, era: 2 });
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "myGame" })));
    expect(headerButton()).toHaveTextContent("Lantern GuildEra 2");
    expect(unitsLink()).toHaveAttribute("href", "/units?faction=Faction_Lantern&era=2");
    expect(router.state.location.search).toBe("?era=1");
  });

  it("keeps the half that another tab chose while this one slept", async () => {
    await openAt("/units");
    await press(headerButton());
    // No event: a browser does not send it to a page that it has put to sleep.
    keepGame({ faction: lantern });
    await choose("Era 2");
    expect(kept()).toEqual({ faction: lantern, era: 2 });
    expect(headerButton()).toHaveTextContent("Lantern GuildEra 2");
  });

  it.each([
    ["null"],
    ["[]"],
    ["7"],
    ['{"faction":"Kin","era":"soon"}'],
    ['{"faction":{"key":"Faction_Lantern","name":{"en":"Lantern Guild"}},"era":99}'],
    ['{"faction":{"key":7,"name":"Lantern Guild"},"era":[2]}'],
    ["{"],
  ])("starts afresh from %s", async (text) => {
    localStorage.setItem("myGame", text);
    await openAt("/units");
    expect(headerButton()).toHaveTextContent(/^My faction$/);
  });

  it("marks my Era in the prices of the other Eras", async () => {
    keepGame({ era: 2 });
    await openAt("/units?open=Unit_Spark");
    expect(screen.getByRole("row", { name: /your Era/ })).toHaveTextContent("Era 1 to 2100 Labour your Era");
  });
});
