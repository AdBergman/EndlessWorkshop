import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { codex } from "@/game/answers/codex";
import { search } from "@/game/answers/search";
import { thingTrait } from "@/game/answers/thingTrait";
import { forgetAll } from "@/game/load";
import type { Hit, SearchAnswer } from "@/game/types";

vi.mock("@/pages/CodexPage", () => ({ default: () => <main>The old Codex</main> }));
vi.mock("@/units/UnitsPage", () => ({ default: () => <main>All units</main> }));

const trait = (name: string, points?: number): Hit => ({ ref: { kind: "trait", key: name, name }, points });
const aFew: Hit[] = [trait("Zealous", -5), trait("AI Friend"), trait("Action Hero", 10)];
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
    const answer = pathname.endsWith("/search") ? find(searchParams) : { "/api/game/codex": front }[pathname];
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
const rows = () => within(screen.getByRole("main")).getAllByRole("listitem");
const hits = () => [...document.querySelectorAll("main [data-name] strong")].map(({ textContent }) => textContent);

describe("the front of the Codex", () => {
  it("leads to every list with the number of its rows, also where several kinds are one list", async () => {
    await openAt("/codex?view=contents");
    const realm = within(screen.getByRole("region", { name: "Realm" }));
    expect(await realm.findByRole("link", { name: "Technologies 5" })).toHaveAttribute("href", "/tech");
    // One action for all and four of single factions.
    expect(realm.getByRole("link", { name: "Actions 5" })).toHaveAttribute("href", "/codex?view=contents&kind=action");
    expect(screen.getByRole("link", { name: "Copper" })).toHaveAttribute("href", "/codex?view=entry&entry=GameDust");
  });

  it("has every kind of the game somewhere", async () => {
    const { contents, moreKinds } = await import("./contents");
    const { listOfKind } = await import("../lists");
    const there = [...contents.flatMap(({ rows }) => rows.flatMap(({ kinds = [] }) => kinds)), ...moreKinds];
    // These stand on the page of what they belong to: a hero has the tree, a resource the extractor, and Winning the paths.
    const withAnother = ["heroSkillTree", "extractor", "victoryCondition", "victoryPath"];
    expect(codex.kinds.map(({ kind }) => kind).filter((kind) => !there.includes(kind) && !withAnother.includes(kind))).toEqual([]);
    for (const { kinds = [], address } of contents.flatMap(({ rows }) => rows)) {
      if (address.includes("kind=")) expect(new Set(kinds.flatMap((kind) => listOfKind(kind).kinds))).toEqual(new Set(kinds));
    }
  });

  it("stands there without its numbers when they cannot be loaded", async () => {
    front = undefined;
    await openAt("/codex?view=contents");
    expect(within(screen.getByRole("region", { name: "War" })).getByRole("link", { name: "Units" })).toHaveAttribute("href", "/units");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("the search of the Codex", () => {
  it("is where the key / leads, finds while one types, and opens the first with Enter", async () => {
    const address = await openAt("/codex?view=contents");
    await userEvent.keyboard("/light");
    expect(document.querySelector("dialog")).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "13 for “light”" })).toBeInTheDocument();
    expect(address()).toBe("/codex?view=contents&q=light");
    expect(box()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(document.activeElement).toHaveTextContent("Lights Out");
    await userEvent.click(box());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(address()).toBe("/units?open=Unit_Lighthouse"));
  });

  it("opens the new entry of what has no other page, which knows the way back", async () => {
    await openAt("/codex?view=contents&q=light");
    vi.stubGlobal("fetch", async () => Response.json(thingTrait));
    await userEvent.click(await screen.findByRole("link", { name: /^First Lights/ }));
    expect(await screen.findByRole("link", { name: "← “light”" })).toHaveAttribute("href", "/codex?view=contents&q=light");
  });

  it("counts the kinds at the side, and shows one of them", async () => {
    const address = await openAt("/codex?view=contents&q=light");
    const kinds = within(await screen.findByRole("navigation", { name: "Kinds" }));
    await waitFor(() => expect(kinds.getByRole("link", { name: "Everything 13" })).toHaveAttribute("aria-current", "page"));
    await userEvent.click(kinds.getByRole("link", { name: "Quests 3" }));
    expect(address()).toBe("/codex?view=contents&kind=quest&q=light");
    expect(asked.at(-1)?.get("kind")).toBe("quest");
  });

  it("counts the pages of the site too, but not among the things of a kind", async () => {
    await openAt("/codex?view=contents&q=win+by+influence");
    expect(await screen.findByRole("heading", { name: "14 for “win by influence”" })).toBeInTheDocument();
    expect(hits()).toHaveLength(14);
    expect(hits()[0]).toBe("Winning");
    const kinds = within(screen.getByRole("navigation", { name: "Kinds" }));
    await userEvent.click(kinds.getByRole("link", { name: "Quests 3" }));
    expect(await screen.findByRole("heading", { name: /^13 for/ })).toHaveTextContent("13 for “win by influence” in Quests");
    expect(hits()).not.toContain("Winning");
    expect(kinds.getByRole("link", { name: "Everything 14" })).toBeInTheDocument();
  });

  it("says when nothing has these words, and when it could not be loaded", async () => {
    find = (question) => ({ q: question.get("q") ?? "", all: 0, kinds: [], hits: [] });
    await openAt("/codex?view=contents&q=xyz");
    expect(await screen.findByText("Nothing in the game is called “xyz”, and nothing says it. Try a shorter word.")).toBeInTheDocument();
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
    const address = await openAt("/codex?view=contents&q=some");
    await userEvent.click(await screen.findByRole("button", { name: "Show 30 more" }));
    await waitFor(() => expect(hits()).toHaveLength(130));
    expect(document.activeElement).toHaveTextContent("Trait 100");
    // Whoever comes back finds as many.
    expect(address()).toBe("/codex?view=contents&q=some&all=1");
  });
});

describe("the list of a kind", () => {
  it("has all of it by name, and says of a trait what it costs", async () => {
    find = () => ({ q: "", all: 3, kinds: [], hits: aFew });
    await openAt("/codex?view=contents&kind=trait");
    await waitFor(() => expect(hits()).toEqual(["Action Hero", "AI Friend", "Zealous"]));
    expect(asked[0].toString()).toBe("kind=trait&most=500");
    expect(rows().find((row) => row.textContent?.startsWith("Zealous"))).toHaveTextContent("Zealous" + "For a faction of your own" + "−5 points");
  });

  it("leads to the traits for a custom faction, which were once a part of this list", async () => {
    find = () => ({ q: "", all: 3, kinds: [], hits: aFew });
    await openAt("/codex?view=contents&kind=trait");
    expect(await screen.findByRole("link", { name: "Traits for a custom faction" })).toHaveAttribute("href", "/factions?view=custom");
  });

  it("sends the old address of that part there", async () => {
    const address = await openAt("/codex?view=contents&kind=trait&own=1");
    expect(address()).toBe("/factions?view=custom");
  });

  it("is on the page that the kind has, but the search finds units here too", async () => {
    const address = await openAt("/codex?view=contents&kind=unit");
    expect(await screen.findByText("All units")).toBeInTheDocument();
    expect(address()).toBe("/units");
  });
});
