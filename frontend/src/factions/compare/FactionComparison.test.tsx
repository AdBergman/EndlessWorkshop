import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { majorFaction } from "@/game/answers/majorFaction";
import { units } from "@/game/answers/units";
import type { FactionTrait, MajorFactionAnswer } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";
import type { Ref } from "@/game/types";

const names: Record<string, string> = Object.fromEntries(factions.major.map(({ ref }) => [ref.key, ref.name]));
/** What is different about a faction. All else is as with the others. */
let different: Record<string, Partial<MajorFactionAnswer>>;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  different = {};
  // jsdom has no windows.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    const key = path.replace("/factions/", "");
    const faction = names[key] && { ...majorFaction, ref: { ...majorFaction.ref, key, name: names[key] }, ...different[key] };
    const answers: Record<string, unknown> = { "/info": info, "/factions": factions, "/units": units };
    const answer = answers[path] ?? faction;
    return answer ? Response.json(answer) : new Response(null, { status: 500 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  await screen.findByRole("heading", { level: 1 });
  return router;
}

const press = (target: Element) => act(async () => userEvent.click(target));
const comparison = async () => within(await screen.findByRole("dialog", { name: "Compare factions" }));
const wordsOf = (element: Element) => element.textContent?.replace(/\s+/g, " ").trim();
/** What stands beside a title, a cell for each faction. What all of them have alike is the last one. */
async function beside(title: string) {
  const head = await (await comparison()).findByRole("rowheader", { name: new RegExp(`^${title}`) });
  const row = head.closest("tr")!;
  const rows = head.getAttribute("rowspan") === "2" ? [row, row.nextElementSibling!] : [row];
  // The names are for a phone and no part of the table.
  return rows.flatMap((one) => [...one.querySelectorAll(":scope > td")]).map((cell) => {
    const copy = cell.cloneNode(true) as Element;
    copy.querySelectorAll("[aria-hidden]").forEach((hidden) => hidden.remove());
    return wordsOf(copy);
  });
}
const trait = (name: string): FactionTrait => ({ ref: { kind: "trait", key: name, name }, effects: [], gives: [], statuses: [] });
const technology = (key: string, name: string): Ref => ({ kind: "technology", key, name });

describe("factions side by side", () => {
  it("starts on the page of one, asks for the second and a third, and Back leads to the page", async () => {
    const router = await openAt("/factions/Faction_Reed");
    await press(screen.getByRole("button", { name: "Compare" }));
    const opened = await comparison();
    expect(await opened.findByRole("heading", { name: "Compare the Reed Folk with" })).toBeInTheDocument();
    // Outside of the page nothing has a look.
    expect(screen.getByRole("dialog").closest("main.page")).toBeInTheDocument();
    expect(opened.getByRole("heading", { name: "Compare" })).toHaveFocus();
    expect(opened.queryByRole("table")).not.toBeInTheDocument();

    await press(opened.getByRole("button", { name: "Lantern Guild" }));
    expect(opened.getByRole("group", { name: "Compared factions" })).toHaveFocus();
    await act(async () => userEvent.selectOptions(opened.getByLabelText("Add to comparison"), "Owl Court"));
    expect(router.state.location.search).toMatch(/^\?compare=Faction_Reed%2CFaction_Lantern%2C/);
    expect(opened.getAllByRole("columnheader", { name: /difficulty/ })).toHaveLength(3);
    expect(opened.queryByLabelText("Add to comparison")).not.toBeInTheDocument();

    await press(opened.getByRole("button", { name: "Remove Reed Folk from comparison" }));
    expect(opened.getAllByRole("columnheader", { name: /difficulty/ })).toHaveLength(2);

    await act(async () => router.navigate(-1));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Reed Folk");
  });

  it("starts from the list with nobody, and closing it leads back to the list", async () => {
    const router = await openAt("/factions");
    await press(screen.getByRole("button", { name: "Compare" }));
    const opened = await comparison();
    expect(await opened.findByRole("heading", { name: "Choose the first faction" })).toBeInTheDocument();
    await press(opened.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("");
  });

  it("says once what all of them have, and who has nothing", async () => {
    different.Faction_Reed = { traits: [trait("Whispers"), trait("Cold Feet")], cannotHave: { count: 1, technologies: [technology("a", "Rope")], buildings: [], openedByPeoples: [technology("b", "Bell")] } };
    different.Faction_Lantern = { traits: [trait("Cold Feet")], cannotHave: { count: 0, technologies: [], buildings: [], openedByPeoples: [] } };
    await openAt("/factions?compare=Faction_Reed,Faction_Lantern,Nobody");
    expect(await beside("Traits")).toEqual([expect.stringContaining("Whispers"), "–", expect.stringMatching(/^Both: ?Cold Feet/)]);
    expect(await beside("Not available")).toEqual(["RopeBuildings unlocked by other Populations: 1", "–"]);
  });

  it("begins with what each one has at the start", async () => {
    await openAt("/factions?compare=Faction_Reed,Faction_Lantern");
    const titles = (await comparison()).getAllByRole("rowheader").map(wordsOf);
    expect(titles.slice(0, 4)).toEqual(["Start", "Playstyle", "Affinity", "Traits"]);
  });

  it("names two factions once on a phone, over their columns, and three in each cell", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    await openAt("/factions?compare=Faction_Reed,Faction_Lantern,Faction_Owl");
    const opened = await comparison();
    const heads = () => opened.getAllByRole("columnheader").map(wordsOf);
    expect(heads()[2]).toMatch(/^Owl Court.*difficulty/);
    await press(opened.getByRole("button", { name: "Remove Owl Court from comparison" }));
    expect(opened.getByRole("group", { name: "Compared factions" })).toHaveFocus();
    expect(heads().slice(0, 2)).toEqual(["Reed Folk", "Lantern Guild"]);
    expect(within(opened.getByRole("group")).getAllByRole("link").map(wordsOf)).toEqual(["Reed Folk", "Lantern Guild"]);
    expect((await beside("Type"))[0]).toContain("difficulty");
  });

  it("has the units with their numbers, and does without the treaties when they cannot be had", async () => {
    await openAt("/factions?compare=Faction_Reed,Faction_Lantern");
    const opened = await comparison();
    const beacon = (await opened.findByRole("rowheader", { name: "Beacon" })).closest("tr")!;
    expect(within(beacon).getAllByRole("cell").map(wordsOf).slice(0, 2)).toEqual(["62", "11–14"]);
    // Its upkeep is not known, and that is not 0.
    expect(within(beacon).getAllByRole("cell").map(wordsOf)).toContain("?");
    expect(opened.queryByRole("rowheader", { name: /^Treaties/ })).not.toBeInTheDocument();
  });
});
