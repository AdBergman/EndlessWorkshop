import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as backendAnswer } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import { MyGameContext, useKeptGame } from "@/game/myGame";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import TechnologiesPage from "./TechnologiesPage";

const lantern = { key: "Faction_Lantern", name: "Lantern Guild" };
const reed = { key: "Faction_Reed", name: "Reed Folk" };

/** The answer of the backend, with more technologies of the first Era. Only the Reed Folk begin with the Rope. */
const [rope, ...others] = [...backendAnswer.technologies].sort((a, b) => +(b.ref.name === "Rope") - +(a.ref.name === "Rope"));
const forReed: Technology = { ...rope, sources: [{ way: "trait", sometimes: false, onlyFor: [{ kind: "majorFaction", ...reed }] }] };
const more = ["Candle", "Soap", "Twine"].map((name) => ({ ...rope, ref: { ...rope.ref, key: `Tech_${name}`, name }, sources: [], unlocks: [] }));
const answer: TechnologiesAnswer = { ...backendAnswer, technologies: [...others, forReed, ...more] };

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  const game: Record<string, unknown> = { "/api/game/technologies": answer, "/api/game/cities": cities, "/api/game/info": info, "/api/game/units": units };
  vi.stubGlobal("fetch", async (path: string) => Response.json(game[path]));
  // jsdom has no dialogs. A browser moves the focus to the first thing in it.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
    this.querySelector<HTMLElement>("button, input")?.focus();
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Page() {
  return (
    <MyGameContext value={useKeptGame()}>
      <TechnologiesPage />
    </MyGameContext>
  );
}

// The page loads it when it is opened. No test waits for that.
beforeAll(() => import("./PlanView"));

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/tech", element: <Page /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  return router;
}

const technologyOf = (name: string) => {
  const { key } = answer.technologies.find((technology) => technology.ref.name === name)!.ref;
  return { key, name };
};
/** A plan as an earlier visit has left it. */
const keep = (faction: typeof lantern, ...names: string[]) =>
  localStorage.setItem("plans", JSON.stringify([{ id: 1, name: `${faction.name} plan`, faction, technologies: names.map(technologyOf) }]));
const kept = (): { name: string; faction: { name: string }; technologies: { name: string }[] }[] => JSON.parse(localStorage.getItem("plans") ?? "[]");
const keptNames = (index = 0) => kept()[index]?.technologies.map(({ name }) => name);

const click = (target: Element) => act(async () => userEvent.click(target));
const press = (keys: string) => act(async () => userEvent.keyboard(keys));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const place = (name: string) => screen.getByRole("spinbutton", { name: `Place of ${name}` });
const said = () => screen.getAllByRole("status").map((line) => line.textContent).join("");
/** Only what everybody sees has a button. */
const undo = () => screen.queryByRole("button", { name: "Undo" });
const takeBack = () => press("{Control>}z{/Control}");
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replaceAll("\u00a0", " ");
/** The headings and the names of the plan, one after the other. */
const order = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => wordsOf(row.querySelector("[data-opens]") ?? row));
const era = (number: number) => screen.getByRole("rowheader", { name: new RegExp(`^Era ${number}`) });
/** Names repeat in what others need, so the one is asked for that opens the row. */
const rowOf = (name: string) => [...document.querySelectorAll("[data-opens]")].find((one) => one.textContent === name)!.closest("tr")!;

/** They are open from the beginning, as for a reader who has left them open. */
const withFilters = () => localStorage.setItem("filtersOpen", "true");
const filters = () => within(screen.getByRole("complementary", { name: "Filters" }));
const title = () => screen.getByRole("heading", { level: 1 });
/** Behind the button with all plans. */
const myPlans = async () => {
  await click(button("My plans"));
  return within(screen.getByRole("region", { name: "My plans" }));
};

const research = `/tech?faction=${lantern.key}`;
const plan = `${research}&view=plan`;

describe("adding to the plan", () => {
  it("gives a technology the next place, says what it costs, and takes it out again", async () => {
    await openAt(research);
    await click(button("Add Soap to the plan"));
    await click(button("Add Rope to the plan"));
    expect(button("Rope, place 2 in the plan, remove")).toHaveAttribute("aria-pressed", "true");
    expect(said()).toContain("Rope added at place 2. Plan: 26 Science");
    expect(screen.getByRole("link", { name: "Plan (2)" })).toBeInTheDocument();
    expect(era(3)).toHaveTextContent("1 more needed");

    await click(button("Soap, place 1 in the plan, remove"));
    expect(keptNames()).toEqual(["Rope"]);
    // The button itself shows it and takes it back.
    expect(button("Add Soap to the plan")).toHaveFocus();
    expect(undo()).not.toBeInTheDocument();
    await takeBack();
    expect(keptNames()).toEqual(["Soap", "Rope"]);
    expect(said()).toContain("Undone. Plan: 26 Science");
  });

  it("says so in this list only, and the keyboard still takes it back", async () => {
    await openAt(research);
    await click(button("Add Soap to the plan"));
    await click(screen.getByRole("link", { name: "Plan (1)" }));
    expect(said()).toBe("");
    await takeBack();
    expect(kept()).toEqual([]);
  });

  it("adds a whole Era", async () => {
    await openAt(research);
    await click(button("Add all of Era 1"));
    expect(keptNames()).toEqual(["Candle", "Rope", "Soap", "Twine"]);
    expect(said()).toContain("4 added. Plan: 67 Science");
    expect(era(1)).toHaveTextContent("4 in the plan");
    await click(button("Add all of Era 1"));
    expect(said()).toContain("All of them are in the plan already.");
    await click(undo()!);
    expect(kept()).toEqual([]);
  });

  it("adds only what the reader sees, and leaves a pair to the reader", async () => {
    keep(lantern, "Twin Mirror");
    await openAt(`${research}&q=lens, soap`);
    await click(button("Add all of Era 2"));
    expect(keptNames()).toEqual(["Twin Mirror"]);
    expect(said()).toContain("Left out: Ground Lens or Twin Mirror, only one can be researched.");
    await click(button("Add all of Era 1"));
    expect(keptNames()).toEqual(["Twin Mirror", "Soap"]);
  });

  it("finds the cheapest order", async () => {
    keep(lantern, "Rope", "Soap", "Twine");
    await openAt(research);
    await click(button("Add Ground Lens to the plan"));
    await click(within(screen.getByRole("navigation", { name: "Views of the technologies" })).getByRole("link", { name: /^Plan/ }));
    await click(button("Cheapest order"));
    expect(keptNames()).toEqual(["Rope", "Soap", "Ground Lens", "Twine"]);
    expect(said()).toMatch(/^Cheapest order\. Plan: \d+ Science, \d+ less/);

    // The second time there is nothing to change, and the way back is still there.
    await click(button("Cheapest order"));
    expect(said()).toContain("This is the cheapest order already.");
    await click(undo()!);
    expect(keptNames()).toEqual(["Rope", "Soap", "Twine", "Ground Lens"]);
  });

  it("does not offer what the faction begins with, or cannot have", async () => {
    await openAt(`/tech?faction=${reed.key}&q=rope, mirror`);
    expect(rowOf("Rope")).toHaveTextContent("Known");
    expect(screen.queryByRole("button", { name: /to the plan$/ })).not.toBeInTheDocument();
  });

  it("works from the details too", async () => {
    await openAt(`${research}&open=${technologyOf("Twin Mirror").key}`);
    const details = within(screen.getByRole("region", { name: "Technology details" }));
    expect(wordsOf(details.getByText("Requires", { selector: "dt" }).nextElementSibling)).toBe("Rope, Era 1, not in the plan");
    await click(details.getByRole("button", { name: "Add to the plan" }));
    expect(details.getByText("Place 1: 57 Science")).toBeInTheDocument();
    await click(details.getByRole("button", { name: "Remove from the plan" }));
    expect(keptNames()).toEqual([]);
  });
});

describe("the plan", () => {
  it("shows the order with its prices, and where an Era begins", async () => {
    keep(lantern, "Rope", "Soap", "Ground Lens");
    await openAt(plan);
    expect(order()).toEqual([
      expect.stringMatching(/^Era 1 2 technologies for 26 Science/),
      "Rope",
      "Soap",
      expect.stringMatching(/^Era 2 begins after 26 Science 1 technology for 44 Science/),
      "Ground Lens",
      expect.stringMatching(/^Era 3 begins after 70 Science/),
    ]);
    expect(within(rowOf("Ground Lens")).getAllByRole("cell").slice(0, 2).map(wordsOf)).toEqual(["44 Science", "70"]);
    expect(screen.getByRole("link", { name: "Technologies (3)" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("70 Science")).toBeInTheDocument();
  });

  it("says what the faction starts with", async () => {
    await openAt(`/tech?faction=${reed.key}&view=plan`);
    expect(screen.getByText(/^Known:/)).toHaveTextContent("Known: Rope");
    expect(screen.getByText(/^Nothing planned yet/)).toBeInTheDocument();
    // A table without rows would only say zero.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await click(button("Rope"));
    expect(screen.getByRole("region", { name: "Technology details" })).toHaveTextContent("Rope");
  });

  it("goes to where an Era begins, and says which one is next for a reader who counts them", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: lantern, technologies: 2 }));
    keep(lantern, "Rope", "Soap", "Ground Lens");
    const router = await openAt(plan);
    expect(rowOf("Ground Lens")).toHaveTextContent("Next, with 2 already researched");
    expect(rowOf("Soap")).not.toHaveTextContent("Next");
    await click(screen.getByRole("link", { name: "Era 2 after 26" }));
    expect(router.state.location.hash).toBe("#plan-era-2");
    expect(era(2)).toHaveFocus();
  });

  it("begins where the reader is, and says so where it can be changed", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: lantern, era: 2 }));
    await openAt(research);
    await click(button("Add Ground Lens to the plan"));
    expect(said()).toContain("Ground Lens added at place 1. Plan: 44 Science");
    expect(kept()[0]).toMatchObject({ known: 2 });
    await click(screen.getByRole("link", { name: "Plan (1)" }));
    expect(order()).toEqual([
      expect.stringMatching(/^Era 2 1 technology for 44 Science/),
      "Ground Lens",
      expect.stringMatching(/^Era 3 begins after 44 Science/),
    ]);
    expect(rowOf("Ground Lens")).not.toHaveTextContent("unlocks at");

    const known = screen.getByRole("spinbutton", { name: "Already researched" });
    expect(known).toHaveValue(2);
    await click(known);
    await press("1{Enter}");
    expect(said()).toContain("Already researched: 1. Plan: at least 44 Science");
    expect(kept()[0]).toMatchObject({ known: 1 });
    expect(rowOf("Ground Lens")).toHaveTextContent("Era 2 unlocks at 2 technologies, here you have 1");
    // It stands with another Era now, and the keyboard with it.
    expect(screen.getByRole("spinbutton", { name: "Already researched" })).toHaveFocus();
    // Leaving takes it too, and nothing known is what every plan had before.
    await press("{Backspace}0");
    await click(title());
    expect(said()).toContain("Already researched: 0.");
    expect(kept()[0]).not.toHaveProperty("known");
    await takeBack();
    expect(kept()[0]).toMatchObject({ known: 1 });
  });

  it("does not move the beginning of a plan that is there already", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: lantern, era: 2, technologies: 3 }));
    keep(lantern, "Rope");
    await openAt(research);
    await click(button("Add Soap to the plan"));
    expect(kept()[0]).not.toHaveProperty("known");
    expect(said()).toContain("26 Science");
  });

  it("marks the next one from where it begins", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: lantern, technologies: 2 }));
    keep(lantern, "Soap", "Ground Lens");
    localStorage.setItem("plans", JSON.stringify([{ ...kept()[0], known: 1 }]));
    await openAt(plan);
    expect(rowOf("Ground Lens")).toHaveTextContent("Next, with 2 already researched");
  });

  it("moves a technology to the place that is typed", async () => {
    keep(lantern, "Rope", "Soap", "Twine", "Candle");
    await openAt(plan);
    await click(place("Candle"));
    await press("2{Enter}");
    expect(keptNames()).toEqual(["Rope", "Candle", "Soap", "Twine"]);
    expect(said()).toContain("Candle moved to place 2. Plan: ");
    // The rows show it.
    expect(undo()).not.toBeInTheDocument();
    expect(place("Candle")).toHaveFocus();
    await press("9{Enter}");
    expect(keptNames()).toEqual(["Rope", "Soap", "Twine", "Candle"]);
    await press("1{Escape}");
    expect(place("Candle")).toHaveValue(4);
    await press("1");
    await click(button("Sort by Era"));
    expect(keptNames()).toEqual(["Rope", "Soap", "Twine", "Candle"]);
  });

  it("keeps the keyboard at the button that moves or removes", async () => {
    keep(lantern, "Rope", "Soap", "Twine");
    await openAt(plan);
    button("Move Twine up").focus();
    await press("{Enter}");
    expect(keptNames()).toEqual(["Rope", "Twine", "Soap"]);
    expect(button("Move Twine up")).toHaveFocus();
    await press("{Enter}");
    // At the top there is only the way down.
    expect(button("Move Twine down")).toHaveFocus();
    await press("{Enter}");
    expect(keptNames()).toEqual(["Rope", "Twine", "Soap"]);

    button("Remove Twine").focus();
    await press("{Enter}");
    expect(button("Remove Soap")).toHaveFocus();
    await press("{Enter}");
    expect(button("Remove Rope")).toHaveFocus();
    await press("{Enter}");
    expect(screen.getByText(/^Nothing planned yet/)).toHaveFocus();
  });

  it("offers for a while to bring a row back that was removed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const pass = (seconds: number) => act(async () => void vi.advanceTimersByTime(seconds * 1000));
      keep(lantern, "Rope", "Soap", "Twine");
      await openAt(plan);
      await click(button("Remove Soap"));
      expect(screen.getAllByText("Soap removed. Plan: 26 Science")).toHaveLength(2);
      await pass(7);
      await act(async () => userEvent.hover(undo()!));
      await pass(20);
      await act(async () => userEvent.unhover(undo()!));
      await click(undo()!);
      expect(keptNames()).toEqual(["Rope", "Soap", "Twine"]);
      expect(rowOf("Soap").querySelector("[data-opens]")).toHaveFocus();
      expect(undo()).not.toBeInTheDocument();

      await click(button("Remove Soap"));
      await pass(9);
      expect(undo()).not.toBeInTheDocument();
      // The keyboard still can.
      await takeBack();
      expect(keptNames()).toEqual(["Rope", "Soap", "Twine"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes from name to name with the arrows, and leaves the field for the place alone", async () => {
    keep(lantern, "Rope", "Soap", "Twine");
    await openAt(plan);
    rowOf("Rope").querySelector<HTMLElement>("[data-opens]")!.focus();
    await press("{ArrowDown}{ArrowDown}{ArrowUp}");
    expect(document.activeElement).toHaveTextContent("Soap");
    expect(keptNames()).toEqual(["Rope", "Soap", "Twine"]);
    place("Soap").focus();
    await press("{ArrowDown}");
    expect(place("Soap")).toHaveFocus();
  });

  it("warns in words, stops nothing, and puts it right with one press", async () => {
    keep(lantern, "Twin Mirror");
    await openAt(plan);
    expect(rowOf("Twin Mirror")).toHaveTextContent("Requires Rope first");
    // Said once, where it can be put right.
    expect(rowOf("Twin Mirror")).toHaveTextContent("Era 3 unlocks at 3 technologies, here you have 0Add 3 technologies before it");
    expect(screen.getByText("at least 57 Science")).toBeInTheDocument();
    expect(screen.queryByText(/more technolog|unlocks after \d/)).not.toBeInTheDocument();
    await click(button("Add it before"));
    expect(within(rowOf("Twin Mirror")).getByRole("button", { name: "Twin Mirror" })).toHaveFocus();
    expect(keptNames()).toEqual(["Rope", "Twin Mirror"]);
    await click(button("Move Rope down"));
    await click(button("Move it before"));
    expect(keptNames()).toEqual(["Rope", "Twin Mirror"]);
    expect(rowOf("Twin Mirror")).not.toHaveTextContent("Requires");
    // Rope opens the one, and Twin Mirror is the other.
    expect(screen.getByText("Soup Kitchen and Twin Mirror make research cheaper. Not included here.")).toBeInTheDocument();
  });

  it("says once what an Era needs, and moves what comes too early to where it is open", async () => {
    keep(lantern, "Rope", "Ground Lens", "Candle", "Soap", "Twine");
    await openAt(plan);
    expect(rowOf("Ground Lens")).toHaveTextContent("Era 2 unlocks at 2 technologies, here you have 1");
    await click(button("Move it to place 3"));
    expect(keptNames().slice(0, 3)).toEqual(["Rope", "Candle", "Ground Lens"]);
    expect(button("Ground Lens")).toHaveFocus();
  });

  it("does not bring a row along that is open in the list of all and not in the plan", async () => {
    keep(lantern, "Rope", "Soap");
    const router = await openAt(`${research}&open=${technologyOf("Twin Mirror").key}`);
    await click(screen.getByRole("link", { name: "Plan (2)" }));
    expect(router.state.location.search).not.toContain("open=");
    cleanup();
    await openAt(`${research}&open=${technologyOf("Soap").key}`);
    await click(screen.getByRole("link", { name: "Plan (2)" }));
    expect(screen.getByRole("region", { name: "Technology details" })).toBeInTheDocument();
  });

  it("counts one of two that exclude each other", async () => {
    keep(lantern, "Ground Lens", "Rope", "Twin Mirror");
    await openAt(plan);
    expect(rowOf("Twin Mirror")).toHaveTextContent("Exclusive with Ground Lens, at place 1: only one can be researched");
    expect(screen.getByRole("link", { name: "Plan (2)" })).toBeInTheDocument();
    await click(within(rowOf("Twin Mirror")).getByRole("button", { name: "Remove Ground Lens" }));
    expect(keptNames()).toEqual(["Rope", "Twin Mirror"]);
    expect(place("Twin Mirror")).toHaveValue(2);
  });

  it("keeps the name of a technology that is gone", async () => {
    localStorage.setItem("plans", JSON.stringify([{ faction: lantern, technologies: [{ key: "Tech_Abacus", name: "Abacus" }, technologyOf("Rope")] }]));
    await openAt(plan);
    expect(screen.getByText("No longer in the game: Abacus")).toBeInTheDocument();
    expect(place("Rope")).toHaveValue(1);
  });

  it.each(["{Control>}z{/Control}", "{Meta>}z{/Meta}"])("takes back the last change with %s, but not in a field", async (keys) => {
    keep(lantern, "Rope", "Soap", "Twine");
    await openAt(plan);
    button("Move Twine up").focus();
    await press("{Enter}");
    await click(place("Soap"));
    await press(keys);
    expect(keptNames()).toEqual(["Rope", "Twine", "Soap"]);

    button("Move Twine down").focus();
    await press(keys);
    expect(keptNames()).toEqual(["Rope", "Soap", "Twine"]);
    expect(said()).toContain("Undone");
    // There is no way down for the last one.
    expect(button("Move Twine down")).toBeDisabled();
    await press(keys);
    expect(keptNames()).toEqual(["Rope", "Soap", "Twine"]);
  });

  it("adds between two rows", async () => {
    keep(lantern, "Rope", "Soap");
    await openAt(plan);
    await click(button("Add a technology before Soap"));
    const dialog = within(screen.getByRole("dialog", { name: "Add a technology before Soap" }));
    expect(dialog.getAllByRole("listitem").map(wordsOf)).toEqual([
      "Candle Era 1, Trade",
      "Twine Era 1, Trade",
      "Ground Lens Era 2, Wonder",
      "Twin Mirror Era 3, Shutters",
      "Talking to Owls From a quest, Company",
    ]);
    await press("{Enter}");
    expect(keptNames()).toEqual(["Rope", "Soap"]);
    await press("snuffer{Enter}");
    expect(keptNames()).toEqual(["Rope", "Twin Mirror", "Soap"]);
    expect(within(screen.getByRole("table")).getByRole("button", { name: "Twin Mirror" })).toHaveFocus();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("the plans of a reader", () => {
  it("are one for each faction, and none is lost by a change of the faction", async () => {
    keep(lantern, "Rope");
    withFilters();
    await openAt(research);
    const choose = (name: string) => click(filters().getByRole("button", { name: new RegExp(`^${name}`) }));
    await choose("Reed Folk");
    await click(button("Add Soap to the plan"));
    expect(kept().map((one) => one.name)).toEqual(["Reed Folk plan", "Lantern Guild plan"]);
    await choose("Lantern Guild");
    expect(button("Rope, place 1 in the plan, remove")).toBeInTheDocument();
    expect([keptNames(0), keptNames(1)]).toEqual([["Soap"], ["Rope"]]);
  });

  it("can be named, begun, chosen and deleted, and a deleted one comes back", async () => {
    keep(lantern, "Rope");
    const router = await openAt(plan);
    await click((await myPlans()).getByRole("button", { name: "Rename" }));
    await press("Fast light{Enter}");
    expect(title()).toHaveTextContent("Fast light");
    expect(button("My plans")).toHaveFocus();
    await click((await myPlans()).getByRole("button", { name: "New" }));
    expect(title()).toHaveTextContent("Lantern Guild plan");
    const all = await myPlans();
    expect(all.getByRole("button", { name: "New" })).toBeDisabled();
    expect(all.getByRole("button", { current: true })).toHaveTextContent("Lantern Guild plan");
    await click(all.getByRole("button", { name: /Fast light$/ }));
    expect(button("My plans")).toHaveFocus();
    expect(order()).toContain("Rope");
    await click((await myPlans()).getByRole("button", { name: "Delete" }));
    expect(kept().map(({ name }) => name)).toEqual(["Lantern Guild plan"]);
    expect(button("My plans")).toHaveFocus();
    await press("{Control>}z{/Control}");
    expect(kept().map(({ name }) => name)).toEqual(["Fast light", "Lantern Guild plan"]);
    expect(router.state.location.search).toContain(lantern.key);
  });

  it("keep their names when another one opens while a name is typed", async () => {
    // Neither is kept yet, so both would be number 1.
    const router = await openAt(plan);
    await click((await myPlans()).getByRole("button", { name: "Rename" }));
    await press("Fast light");
    await act(async () => router.navigate(`/tech?faction=${reed.key}&view=plan`));
    expect(screen.getByRole("textbox", { name: "Name of the plan" })).toHaveValue("Reed Folk plan");
    await click(button("Save"));
    expect(title()).toHaveTextContent("Reed Folk plan");
    expect(kept()).toEqual([]);
  });

  it("can be opened without a faction in the address", async () => {
    keep(reed, "Soap");
    const router = await openAt("/tech?view=plan");
    await click(button(/Reed Folk plan$/));
    expect(router.state.location.search).toBe(`?view=plan&faction=${reed.key}`);
    expect(order()).toContain("Soap");
  });

  it("begin in the list where everything can be added, and Back leads to the factions again", async () => {
    const router = await openAt("/tech?view=plan");
    await click(button(reed.name));
    expect(router.state.location.search).toBe(`?faction=${reed.key}`);
    await click(button("Add Soap to the plan"));
    expect(keptNames()).toEqual(["Soap"]);
    await act(() => router.navigate(-1));
    // Now there is one to go on with.
    await click(button(reed.name));
    expect(order()).toContain("Soap");
  });

  it("follow what another tab does, and Undo does not touch that", async () => {
    await openAt(research);
    await click(button("Add Rope to the plan"));
    keep(lantern, "Rope", "Twine");
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "plans" })));
    expect(button("Twine, place 2 in the plan, remove")).toBeInTheDocument();
    await takeBack();
    expect(keptNames()).toEqual(["Rope", "Twine"]);
  });

  it("lose nothing that another tab has added while this one slept", async () => {
    keep(lantern, "Rope");
    await openAt(research);
    // No event: a browser does not send it to a page that it has put to sleep.
    keep(lantern, "Rope", "Twine");
    await click(button("Add Soap to the plan"));
    expect(keptNames()).toEqual(["Rope", "Twine", "Soap"]);
  });

  it("stay while the page is open, also when the browser saves nothing", async () => {
    const full = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    await openAt(research);
    await click(button("Add Rope to the plan"));
    // To another page and back.
    cleanup();
    await openAt(research);
    expect(button("Rope, place 1 in the plan, remove")).toBeInTheDocument();
    expect(kept()).toEqual([]);

    full.mockRestore();
    await click(button("Add Soap to the plan"));
    expect(keptNames()).toEqual(["Rope", "Soap"]);
  });

  it.each(["{", "null", "7", '[{"faction":7}]', '{"plans":[]}', '[{"faction":{"key":"Faction_Lantern","name":"L"},"technologies":{"a":1}}]'])(
    "start afresh from %s",
    async (text) => {
      localStorage.setItem("plans", text);
      await openAt(research);
      await click(button("Add Rope to the plan"));
      expect(keptNames()).toEqual(["Rope"]);
    },
  );
});

it("begins a plan for the faction that the reader plays", async () => {
  localStorage.setItem("myGame", JSON.stringify({ faction: { key: lantern.key, name: lantern.name } }));
  const router = await openAt("/tech");
  await click(button(`Plan for the ${lantern.name}`));
  expect(router.state.location.search).toBe(`?faction=${lantern.key}`);
  expect(button("Add Rope to the plan")).toBeInTheDocument();
});

it("leads to an Era on a phone with a choice that filters nothing", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const many = Array.from({ length: 40 }, (_, index) => ({ ...rope, ref: { ...rope.ref, key: `Tech_${index}` } }));
  const others = fetch;
  vi.stubGlobal("fetch", async (path: string) =>
    path === "/api/game/technologies" ? Response.json({ ...answer, technologies: [...answer.technologies, ...many] }) : others(path),
  );
  const router = await openAt("/tech");
  const choice = screen.getByRole("combobox", { name: "Go to Era" });
  await act(async () => userEvent.selectOptions(choice, "Era 2"));
  expect(router.state.location.search + router.state.location.hash).toBe("#era-2");
  expect(document.activeElement).toHaveTextContent(/^Era 2/);
  expect(choice).toHaveDisplayValue("Go to Era");
});

describe("how many technologies I have", () => {
  const amount = () => screen.getByRole("spinbutton", { name: /^Already researched/ });
  beforeEach(withFilters);

  it("says my next price in each open Era and what is missing for the next one, and is kept", async () => {
    await openAt(research);
    await click(amount());
    await press("2");
    expect(era(1)).toHaveTextContent("next price 17 Science");
    expect(wordsOf(rowOf("Soap"))).toContain("17 Science");
    expect(wordsOf(rowOf("Soap"))).not.toContain("from 17");
    expect(era(2)).toHaveTextContent("next price 44 Science");
    expect(era(3)).toHaveTextContent("unlocks after 3 technologies 1 more needed");
    expect(JSON.parse(localStorage.getItem("myGame")!)).toEqual({ technologies: 2 });
    await act(async () => userEvent.clear(amount()));
    expect(wordsOf(rowOf("Soap"))).toContain("from 13 Science");
  });

  it.each(["-3", "0", "1.5", "4000", '"11"', "{}"])("does not believe %s", async (number) => {
    localStorage.setItem("myGame", `{"technologies":${number}}`);
    await openAt(research);
    expect(amount()).toHaveValue(null);
  });
});

describe("my Era", () => {
  it("is not waited for once it is there", async () => {
    localStorage.setItem("myGame", '{"era":2}');
    keep(lantern, "Soap");
    await openAt(research);
    expect(era(2)).not.toHaveTextContent("more needed");
    await click(button("Add Candle to the plan"));
    expect(era(3)).toHaveTextContent("1 more needed");
  });

  it.each([
    ["a phone, where the filters stand far above it", true, "#era-2"],
    ["a wide window, where the filters stay in view", false, ""],
  ])("comes after a filter on %s", async (_, matches, place) => {
    localStorage.setItem("myGame", '{"era":2}');
    vi.stubGlobal("matchMedia", () => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    // The reader is above the whole list.
    vi.spyOn(HTMLTableSectionElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500));
    withFilters();
    const router = await openAt("/tech");
    // In a small window they are a dialog over the page.
    if (matches) await click(button("Filters"));
    const dust = () => screen.getByRole("group", { name: "Yield" }).querySelector("button")!;
    await click(dust());
    expect(router.state.location.search).toBe("?helps=dust");
    expect(router.state.location.hash).toBe(place);
    // Whoever takes it away stays at the filters.
    await click(dust());
    expect(router.state.location.hash).toBe("");
  });

  it("does not take a reader away from the search field", async () => {
    localStorage.setItem("myGame", '{"era":2}');
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.spyOn(HTMLTableSectionElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500));
    const router = await openAt("/tech");
    await click(button("Filters"));
    await act(async () => userEvent.type(screen.getByLabelText(/^Search technologies/), "rope"));
    expect(router.state.location.search + router.state.location.hash).toBe("?q=rope");
  });
});
