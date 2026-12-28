import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as backendAnswer } from "@/game/answers/technologies";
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
  answers = async (path) => Response.json(path === "/api/game/cities" ? cities : path === "/api/game/info" ? info : answer);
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
const buttons = () => within(screen.getByRole("group", { name: "Helps with" })).getAllByRole("button").map((one) => one.textContent);
/** Headings, and under them each technology with what it opens and gives. */
const list = () =>
  within(screen.getByRole("table", { name: "Technologies" }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      const name = row.querySelector("[data-opens]");
      return name ? `${name.textContent}: ${wordsOf(row.lastElementChild)}` : wordsOf(row);
    });
/** What is bold and green. */
const answersIn = (name: string) =>
  [...screen.getByRole("button", { name }).closest("tr")!.querySelectorAll("[class*=helps]")].map(wordsOf);

describe("Helps with", () => {
  it("shows what gives some, with the reason and the price of a building first, and last what only saves some", async () => {
    const router = await openAt("/tech");
    await click("Dust");
    expect(router.state.location.search).toBe("?helps=dust");
    expect(list()).toEqual([
      expect.stringMatching(/^Era 1/),
      "Posts: Build Lamp Post +4 Copper per Level (from 40 Labour · Copper, by a rule) · +3 Copper on Capital" +
        " · Build Soup Kitchen · +1 Soup on Capital",
      expect.stringMatching(/^Era 2/),
      "Exchange: Converter: Moonlighting Labour becomes Copper.",
      ...[3, 4, 5, 6].map((era) => expect.stringMatching(new RegExp(`^Era ${era} 0`))),
      "Saves Dust 1",
      "Thrift: −20% Copper cost on Posts",
    ]);
    expect(answersIn("Posts")).toEqual(["+4 Copper per Level", "+3 Copper on Capital"]);
    expect(answersIn("Thrift")).toEqual([]);
    // It does not stand under its Era.
    expect(screen.getByRole("button", { name: "Thrift" }).closest("tr")).toHaveTextContent("Era 2, from 44 Science");

    await click("Dust");
    expect(router.state.location.search).toBe("");
  });

  it("takes what a neighbour of a District adds", async () => {
    await openAt("/tech?helps=food");
    expect(answersIn("Posts")).toEqual(["Each Bog +1 Food", "+1 Soup on Capital"]);
    expect(buttons()).toContain("Food");
  });

  it("has no button for what a faction cannot use, and leaves such lines out", async () => {
    await openAt(`/tech?faction=${owl.key}&helps=food`);
    expect(buttons()).toEqual(["Dust", "Industry", "Science", "Influence", "Approval"]);
    // The address asks for something that is not there, so nothing is filtered.
    expect(list()).toContain("Posts: Build Soup Kitchen, Lamp Post · +3 Copper on Capital");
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
      "What the buildings do could not be loaded. Only the technologies' own lines are searched. Try again",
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
