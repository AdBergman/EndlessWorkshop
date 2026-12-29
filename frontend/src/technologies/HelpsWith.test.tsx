import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as backendAnswer } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { pictureOf } from "@/game/helpsWith";
import { forgetAll } from "@/game/load";
import type { TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import type { Change, EffectLine, YieldKind } from "@/game/types";
import TechnologiesPage from "./TechnologiesPage";

const owl = info.majorFactions.find(({ name }) => name === "Owl Court")!;
const [post, soup] = ["District_Post", "Improvement_Soup"].map((key) =>
  [...cities.districts.map(({ building }) => building), ...cities.improvements].find(({ ref }) => ref.key === key)!,
);
const rope = backendAnswer.technologies.find(({ ref }) => ref.name === "Rope")!;

const line = (how: Change["how"], of: YieldKind, amount: string, words: string): EffectLine => ({
  text: [{ text: amount }, { icon: pictureOf(of), text: words }],
  change: { how, of: [of] },
});
const technology = (name: string, parts: Partial<Technology>): Technology => ({
  ...rope,
  ref: { ...rope.ref, key: name, name },
  unlocks: [],
  effects: [],
  ...parts,
});
const answer: TechnologiesAnswer = {
  ...backendAnswer,
  technologies: [
    technology("Posts", {
      unlocks: [soup, post].map(({ ref }) => ({ opens: "build", thing: ref })),
      effects: [line("gives", "dust", "+3 ", " Copper on Capital"), line("gives", "food", "+1 ", " Soup on Capital")],
    }),
    technology("Exchange", {
      era: 2,
      unlocks: [
        {
          opens: "conversion",
          name: "Moonlighting",
          text: [{ text: "First in the queue, " }, { icon: "IndustryColored", text: " Labour becomes " }, { icon: "DustColored", text: " Copper." }],
        },
      ],
    }),
    technology("Thrift", { era: 2, lowestPrice: 44, effects: [line("saves", "dust", "-20% ", " Copper cost on Posts")] }),
    technology("Moths", { onlyFor: [owl], effects: [line("takes", "dust", "-1 ", " Copper per Moth")] }),
    technology("Broth", { effects: [line("gives", "food", "+2 ", " Soup on Capital")] }),
  ],
};

let answers: (path: string) => Promise<Response>;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  localStorage.setItem("filtersOpen", "true");
  const game: Record<string, unknown> = { "/api/game/technologies": answer, "/api/game/cities": cities, "/api/game/info": info, "/api/game/units": units };
  answers = async (path) => Response.json(game[path]);
  vi.stubGlobal("fetch", (path: string) => answers(path));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/tech", element: <TechnologiesPage /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  return router;
}

const wordsOf = (element: Element | null) => element?.textContent?.replaceAll("\u00a0", " ").replace(/\s+/g, " ");
const click = (name: string) => act(async () => userEvent.click(screen.getByRole("button", { name })));
/** With how many each would leave. */
const buttons = () => within(screen.getByRole("group", { name: "Helps with" })).getAllByRole("button").map((one) => one.textContent);
const choose = (name: string) =>
  act(async () => userEvent.click(within(screen.getByRole("group", { name: "Helps with" })).getByRole("button", { name: new RegExp(`^${name}`) })));
/** The row that a name opens. */
const rowOf = (name: string) => [...document.querySelectorAll("[data-opens]")].find((one) => one.textContent === name)!.closest("tr")!;
/** Headings, and under them each technology with how it helps, what else it opens, and what else it gives. */
const list = () => {
  const rows = within(screen.getByRole("table", { name: "Technologies" })).getAllByRole("row");
  const titles = [...rows[0].children].map((one) => one.textContent ?? "");
  return rows.slice(1).map((row) => {
    const name = row.querySelector("[data-opens]");
    const cells = ["Helps with", "Unlocks", "Effect", "Other"].flatMap((title) => row.children[titles.findIndex((one) => one.startsWith(title))] ?? []);
    return name ? [name.textContent, ...cells.map((cell) => wordsOf(cell)?.trim())].join(" | ") : wordsOf(row);
  });
};
/** What is bold and green. */
const answersIn = (name: string) =>
  [...rowOf(name).querySelectorAll("[class*=helps]")].map(wordsOf);

describe("Helps with", () => {
  it("shows what gives some, with the reason and the price of a building first, and last what only saves some", async () => {
    const router = await openAt("/tech");
    await choose("Dust");
    expect(router.state.location.search).toBe("?helps=dust");
    expect(list()).toEqual([
      expect.stringMatching(/^Era 1/),
      "Posts | Lamp Post from 40 Labour and Copper, by a rule+4 Copper per Level+3 Copper on Capital | Soup Kitchen improvement+1 Soup on Capital",
      expect.stringMatching(/^Era 2/),
      "Exchange | Moonlighting converter Labour becomes Copper. | ",
      "Dust savings",
      "Thrift | −20% Copper cost on Posts | ",
    ]);
    expect(answersIn("Posts")).toEqual(["+4 Copper per Level", "+3 Copper on Capital"]);
    expect(answersIn("Thrift")).toEqual([]);
    // It does not stand under its Era.
    expect(wordsOf(rowOf("Thrift"))).toMatch(/^ThriftEra 2.*44 ?Science/);

    await choose("Dust");
    expect(router.state.location.search).toBe("");
  });

  it("takes what a neighbour of a District adds", async () => {
    await openAt("/tech?helps=food");
    expect(answersIn("Posts")).toEqual(["Bog +1 Food", "+1 Soup on Capital"]);
    expect(within(rowOf("Posts")).getByText("Each", { selector: "dt" })).toBeInTheDocument();
    expect(buttons()).toContain("Food 2");
  });

  it("has no button for what a faction cannot use, and leaves such lines out", async () => {
    await openAt(`/tech?faction=${owl.key}&helps=food`);
    expect(buttons().map((one) => one?.replace(/ \d+$/, ""))).toEqual(["Dust", "Industry", "Science", "Influence", "Approval"]);
    // The address asks for something that is not there, so nothing is filtered.
    expect(list()).toContain("Posts | Soup Kitchen improvementLamp Post District | +3 Copper on Capital");
    expect(list().join()).toContain("Thrift");
  });

  it("waits for the buildings, because without them the list would be too short", async () => {
    let arrive = (_: Response) => {};
    const others = answers;
    answers = (path) => (path === "/api/game/cities" ? new Promise((resolve) => (arrive = resolve)) : others(path));
    await openAt("/tech?helps=dust");
    expect(screen.getByText("Loading technologies")).toBeInTheDocument();
    await act(async () => arrive(Response.json(cities)));
    expect(answersIn("Posts")).toContain("+4 Copper per Level");
  });

  it("goes on with the technologies' own lines when the buildings cannot be loaded, and says so", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const others = answers;
    answers = async (path) => (path === "/api/game/cities" ? new Response(null, { status: 503 }) : others(path));
    await openAt("/tech?helps=dust");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The effects of the buildings could not be loaded. Only the technologies' own effects are searched. Try again",
    );
    expect(answersIn("Posts")).toEqual(["+3 Copper on Capital"]);

    // The button is gone for a moment, but not the place of whoever pressed it with the keyboard.
    await click("Try again");
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
    answers = others;
    await click("Try again");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.activeElement).toBeInstanceOf(HTMLHeadingElement);
    expect(answersIn("Posts")).toContain("+4 Copper per Level");
  });
});
