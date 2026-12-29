import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { codex } from "@/game/answers/codex";
import { companions } from "@/game/answers/companions";
import { search } from "@/game/answers/search";
import { thingCompanion } from "@/game/answers/thingCompanion";
import { thingTrait } from "@/game/answers/thingTrait";
import { traits } from "@/game/answers/traits";
import { forgetAll } from "@/game/load";
import type { Hit, SearchAnswer } from "@/game/types";
import { rowsOf } from "@/parts/rowsOf";

vi.mock("@/units/UnitsPage", () => ({ default: () => <main>All units</main> }));

const trait = (name: string): Hit => ({ ref: { kind: "trait", key: name, name } });
const many = (count: number) => Array.from({ length: count }, (_, index) => trait(`Trait ${index}`));

/** What was asked of the search, and what it finds. */
const asked: URLSearchParams[] = [];
let find: (question: URLSearchParams) => SearchAnswer | undefined;
let front: typeof codex | undefined;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  asked.length = 0;
  front = codex;
  find = (question) => ({ ...search, q: question.get("q") ?? "" });
  vi.stubGlobal("fetch", async (address: string) => {
    const { pathname, searchParams } = new URL(address, "http://localhost");
    if (pathname.endsWith("/search")) asked.push(searchParams);
    const answer = pathname.endsWith("/search")
      ? find(searchParams)
      : { "/api/game/codex": front, "/api/game/codex/rows": traits, "/api/game/things/Trait_Anybody": { ...thingTrait, inFiles: "values" } }[pathname];
    return answer ? Response.json(answer) : new Response(null, { status: 500 });
  });
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  await screen.findByRole("main");
  await act(async () => undefined);
  return () => router.state.location.pathname + router.state.location.search;
}

const box = () => screen.getByRole("searchbox");
const hits = () => [...document.querySelectorAll("main tbody [data-opens]")].map(({ textContent }) => textContent);
const kindsAtTheSide = () => within(screen.getByRole("navigation", { name: "Contents" }));

describe("the front of the Codex", () => {
  it("is at the plain address, and leads to every list with the number of its rows, also where several kinds are one list", async () => {
    await openAt("/codex");
    const realm = within(screen.getByRole("region", { name: "Realm" }));
    expect(await realm.findByRole("link", { name: "Technologies 5" })).toHaveAttribute("href", "/tech");
    expect(realm.getByRole("link", { name: /^Actions 1$/ })).toHaveAttribute("href", "/codex?kind=action");
    expect(realm.getByRole("link", { name: /^Faction powers 4$/ })).toHaveAttribute("href", "/codex?kind=factionAction");
    expect(realm.getByRole("link", { name: /^Terrains 1$/ })).toHaveAttribute("href", "/codex?kind=terrain");
    expect(realm.getByRole("link", { name: "Natural wonders" })).toHaveAttribute("href", "/codex?kind=naturalWonder");
    expect(screen.queryByRole("navigation", { name: "Contents" })).not.toBeInTheDocument();
  });

  it("has every kind of the game somewhere", async () => {
    const { contents } = await import("./contents");
    const { listOfKind } = await import("../lists");
    const there = contents.flatMap(({ rows }) => rows.flatMap(({ kinds = [] }) => kinds));
    // These stand on the page of what they belong to: a hero has the tree, a resource the extractor and the deposit, and Victory the conditions.
    const withAnother = ["battleSkill", "heroSkillTree", "extractor", "resourceDeposit", "victoryCondition"];
    expect(codex.kinds.map(({ kind }) => kind).filter((kind) => !there.includes(kind) && !withAnother.includes(kind))).toEqual([]);
    for (const { kinds = [], address } of contents.flatMap(({ rows }) => rows)) {
      if (address.includes("?kind=")) expect(new Set(kinds.flatMap((kind) => listOfKind(kind).kinds))).toEqual(new Set(kinds));
    }
  });

  it("stands there without its numbers when they cannot be loaded", async () => {
    front = undefined;
    await openAt("/codex");
    expect(within(screen.getByRole("region", { name: "War" })).getByRole("link", { name: "Units" })).toHaveAttribute("href", "/units");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("the search of the Codex", () => {
  it("is where the key / leads, finds while one types, and opens the first with Enter", async () => {
    const address = await openAt("/codex");
    await userEvent.keyboard("/light");
    expect(document.querySelector("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText(`${search.all} results`)).toBeInTheDocument();
    expect(address()).toBe("/codex?q=light");
    expect(box()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(document.activeElement).toHaveTextContent("Lights Out");
    await userEvent.click(box());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(address()).toBe("/units?open=Unit_Lighthouse"));
  });

  it("opens the page of what has no other, which knows the way back", async () => {
    // An address of the first days of this page.
    await openAt("/codex?view=contents&q=light");
    vi.stubGlobal("fetch", async () => Response.json(thingTrait));
    await userEvent.click(await screen.findByRole("link", { name: /^First Lights/ }));
    expect(await screen.findByRole("link", { name: "Back to “light”" })).toHaveAttribute("href", "/codex?view=contents&q=light");
  });

  it("counts the kinds at the side, and shows one of them", async () => {
    const address = await openAt("/codex?q=light");
    await waitFor(() => expect(kindsAtTheSide().getByRole("link", { name: `Everything ${search.all}` })).toHaveAttribute("aria-current", "page"));
    await userEvent.click(kindsAtTheSide().getByRole("link", { name: "Quests 3" }));
    expect(address()).toBe("/codex?kind=quest&q=light");
    expect(asked.at(-1)?.get("kind")).toBe("quest");
  });

  it("counts the pages of the site too, but not among the things of a kind", async () => {
    await openAt("/codex?q=win+by+influence");
    expect(await screen.findByText(`${search.all + 1} results`)).toBeInTheDocument();
    expect(hits()).toHaveLength(search.all + 1);
    expect(hits()[0]).toBe("Victory");
    await userEvent.click(kindsAtTheSide().getByRole("link", { name: "Quests 3" }));
    expect(await screen.findByText(`${search.all} results`)).toBeInTheDocument();
    expect(hits()).not.toContain("Victory");
    expect(kindsAtTheSide().getByRole("link", { name: `Everything ${search.all + 1}` })).toBeInTheDocument();
  });

  it("shows the key where only that has the word", async () => {
    find = () => ({ q: "teamplayer", all: 1, kinds: [], hits: [{ ref: { kind: "ability", key: "Ability_TeamPlayer_1", name: "Lend a Hand" }, byKey: true }] });
    await openAt("/codex?q=teamplayer");
    expect(await screen.findByRole("row", { name: /^Lend a Hand/ })).toHaveTextContent("Ability_TeamPlayer_1");
  });

  it("says when nothing has these words, and when it could not be loaded", async () => {
    find = (question) => ({ q: question.get("q") ?? "", all: 0, kinds: [], hits: [] });
    await openAt("/codex?q=xyz");
    expect(await screen.findByText("Nothing found for “xyz”.")).toBeInTheDocument();
    find = () => undefined;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await userEvent.type(box(), "z");
    await screen.findByRole("alert");
    find = () => search;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(hits()).toContain("Lighthouse"));
  });

  it("shows the first hundred, and goes on at the next one", async () => {
    find = (question) => ({ q: "some", all: 130, kinds: [], hits: many(130).slice(0, Number(question.get("most"))) });
    const address = await openAt("/codex?q=some");
    await userEvent.click(await screen.findByRole("button", { name: "Show 30 more" }));
    await waitFor(() => expect(hits()).toHaveLength(130));
    expect(document.activeElement).toHaveTextContent("Trait 100");
    // Whoever comes back finds as many.
    expect(address()).toBe("/codex?q=some&all=1");
  });
});

describe("the list of a kind", () => {
  beforeAll(() => import("./KindList"));

  const names = traits.rows.map(({ ref }) => ref.name);

  it("says of each what it does, costs and comes from, and opens the rest under its row", async () => {
    const address = await openAt("/codex?kind=trait");
    await waitFor(() => expect(hits()).toEqual(names));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`${names.length} traits`);
    expect(screen.getByRole("row", { name: /^Anything Goes/ })).toHaveTextContent("Only for factions that players make.");
    expect(screen.getByRole("row", { name: /^Bird Crew/ })).toHaveTextContent("Reed Folk");

    await userEvent.click(screen.getByRole("button", { name: "Anything Goes" }));
    expect(address()).toBe("/codex?kind=trait&open=Trait_Anybody");
    expect(await screen.findByRole("link", { name: "Full entry" })).toHaveAttribute("href", "/codex?view=entry&entry=Trait_Anybody");
    // The values of the game's files stand once, under what it does.
    const values = screen.getByText("Values in the game's files");
    expect(values.compareDocumentPosition(screen.getByText("Copy the key"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("does not open a row that says everything: its name leads to the page of the thing", async () => {
    await openAt("/codex?kind=trait");
    expect(await screen.findByRole("link", { name: "Bird Crew" })).toHaveAttribute("href", "/codex?view=entry&entry=Trait_Reed_Crew");
    expect(screen.queryByRole("button", { name: "Bird Crew" })).not.toBeInTheDocument();
  });

  it("searches only in it, in the order of the server, and keeps the filters", async () => {
    const wanted = [names[2], names[0]];
    find = () => ({ q: "x", all: 2, kinds: [], hits: wanted.map((name) => ({ ref: traits.rows.find(({ ref }) => ref.name === name)!.ref })) });
    const address = await openAt("/codex?kind=trait");
    await waitFor(() => expect(hits()).toEqual(names));
    await userEvent.type(box(), "xy");
    await waitFor(() => expect(hits()).toEqual(wanted));
    expect(asked.at(-1)?.get("kind")).toBe("trait");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`2 of ${names.length} traits`);

    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    await userEvent.click(screen.getByRole("button", { name: /^Reed Folk/ }));
    expect(address()).toBe("/codex?kind=trait&q=xy&faction=Faction_Reed");
    expect(hits()).toEqual([names[2]]);
  });

  it("sends the old address of the traits for a custom faction there", async () => {
    const address = await openAt("/codex?view=contents&kind=trait&own=1");
    expect(address()).toBe("/factions?view=custom");
  });

  it("is on the page that the kind has, but the search finds units here too", async () => {
    const address = await openAt("/codex?kind=unit");
    expect(await screen.findByText("All units")).toBeInTheDocument();
    expect(address()).toBe("/units");
  });

  it.each([
    ["activeSkill", "/codex?view=effects&group=activeSkill"],
    // Each of them repeats an ability.
    ["battleSkill", "/codex?view=effects&kind=ability"],
    ["resourceDeposit", "/cities?view=resources"],
  ])("stands with what it belongs to for the kind %s", async (kind, there) => {
    const address = await openAt(`/codex?kind=${kind}`);
    expect(address()).toBe(there);
  });

  it("says once what every row says, and in the row what only this one does", async () => {
    vi.stubGlobal("fetch", async (address: string) => {
      const answer = address.includes("/things/") ? thingCompanion : address.includes("/rows") ? companions : codex;
      return Response.json(answer);
    });
    await openAt("/codex?kind=partnerEffect");
    const row = await screen.findByRole("row", { name: /^Humming/ });
    const seen = (element: HTMLElement) => within(element).queryAllByText("+3 Songs").filter((line) => !line.closest("[hidden]"));
    expect(row).toHaveTextContent("+1 Warmth");
    expect(screen.getByRole("row", { name: /^Tapping/ })).toHaveTextContent("+1 Range on everybody");
    expect(seen(row)).toHaveLength(0);
    expect(screen.getByText("Every companion effect also has:").parentElement).toHaveTextContent(/\+3 Songs$/);
    // Who takes the table along has no line above it.
    expect(rowsOf("Companion effects")[1][2]).toBe("+1 Warmth; This Hero is Drowsy and cannot have a Pillow.; +3 Songs");

    // What the row leaves out stands there, and what the row says does not stand there again.
    await userEvent.click(within(row).getByRole("button", { name: "Humming" }));
    const details = (await screen.findByRole("link", { name: "Full entry" })).closest("td")!;
    await waitFor(() => expect(seen(details)).toHaveLength(1));
    expect(within(details).queryByText("+1 Warmth")).not.toBeInTheDocument();
    expect(within(details).getByRole("link", { name: /Drowsy/ })).toBeInTheDocument();
  });
});
