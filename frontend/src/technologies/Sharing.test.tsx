import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { build } from "@/game/answers/build";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as answer } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import { MyGameContext, useKeptGame } from "@/game/myGame";
import type { BuildAnswer } from "@/game/technologyTypes";
import TechnologiesPage from "./TechnologiesPage";

const lantern = { key: "Faction_Lantern", name: "Lantern Guild" };
const reed = { key: "Faction_Reed", name: "Reed Folk" };
const mine = { id: 1, name: "Mine", faction: lantern, technologies: [{ key: "Tech_Mirror", name: "Twin Mirror" }] };

/** What was saved on the server, and how it answers to the next one. */
let saved: unknown[];
let answerToSave: () => Promise<Response>;
let shared: BuildAnswer;
const copied = vi.fn<(items: { text: Promise<Blob> }[]) => Promise<void>>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  saved = [];
  shared = build;
  answerToSave = async () => Response.json({ uuid: `uuid-${saved.length}` });
  vi.stubGlobal("fetch", async (address: string, options?: RequestInit) => {
    if (options?.method === "POST") {
      saved.push(JSON.parse(`${options.body}`));
      return answerToSave();
    }
    if (address === "/api/game/technologies") return Response.json(answer);
    if (address === "/api/game/units") return Response.json(units);
    if (address === "/api/game/cities") return Response.json(cities);
    if (address === "/api/game/info") return Response.json(info);
    if (address === "/api/game/technologies/dropped") return Response.json({});
    if (address === "/api/builds/old") return Response.json(shared);
    if (address === "/api/builds/none") return Response.json({ detail: "Invalid UUID string: none" }, { status: 400 });
    return Response.json({ detail: "There is no saved build with this link." }, { status: 404 });
  });
  vi.stubGlobal(
    "ClipboardItem",
    class {
      text: Promise<Blob>;
      constructor(data: Record<string, Promise<Blob>>) {
        this.text = data["text/plain"];
      }
    },
  );
  copied.mockReset().mockImplementation(async ([{ text }]) => void (await text));
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { write: copied } }));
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

const keep = (name: string, value: unknown) => localStorage.setItem(name, JSON.stringify(value));
const plans = (): (typeof mine)[] => JSON.parse(localStorage.getItem("plans") ?? "[]");
const click = (name: string) => act(async () => userEvent.click(screen.getByRole("button", { name })));
/** Another plan of the reader. */
const choose = async (name: string) => {
  await click("My plans");
  await act(async () => userEvent.click(within(screen.getByRole("region", { name: "My plans" })).getByRole("button", { name: new RegExp(`${name}$`) })));
};
const said = () => screen.getAllByRole("status").map((line) => line.textContent).join("");
const lastCopied = async () => (await copied.mock.lastCall![0][0].text).text();
/** What the plan says, one row after the other. */
const rows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent?.replaceAll("\u00a0", " "));

const myPlan = `/tech?view=plan&faction=${lantern.key}`;

describe("Copy link", () => {
  beforeEach(() => keep("plans", [mine]));

  it("saves name, faction and order, and the same plan only once", async () => {
    await openAt(myPlan);
    await click("Copy link");
    expect(saved).toEqual([{ name: "Mine", selectedFaction: lantern.key, techIds: ["Tech_Mirror"] }]);
    expect(await lastCopied()).toMatch(/\/tech\?share=uuid-1$/);
    expect(said()).toContain("Link copied. It keeps this order. Later changes need a new link.");

    await click("Remove Twin Mirror");
    expect(said()).not.toContain("Link copied");
    await click("Undo");
    await click("Copy link");
    expect(saved).toHaveLength(1);
    expect(await lastCopied()).toMatch(/uuid-1$/);
  });

  it("carries in the address with how many technologies known the plan begins", async () => {
    keep("plans", [{ ...mine, known: 2 }]);
    await openAt(myPlan);
    await click("Copy link");
    expect(saved).toEqual([{ name: "Mine", selectedFaction: lantern.key, techIds: ["Tech_Mirror"] }]);
    expect(await lastCopied()).toMatch(/\/tech\?share=uuid-1&known=2$/);
  });

  it("saves once however often it is pressed, and says so when the plan is another one by then", async () => {
    const other = { ...mine, id: 2, name: "Other" };
    keep("plans", [mine, other]);
    let arrive = () => {};
    answerToSave = async () => {
      await new Promise<void>((resolve) => (arrive = resolve));
      return Response.json({ uuid: `uuid-${saved.length}` });
    };
    await openAt(myPlan);
    await click("Copy link");
    await click("Copy link");
    expect(said()).toContain("Making the link");
    await click("Remove Twin Mirror");
    await act(async () => arrive());
    expect(said()).toContain("Link copied. It opens the plan as it was before you changed it: copy it again for the new one.");
    expect(saved).toHaveLength(1);

    await click("Undo");
    await choose("Other");
    await click("Copy link");
    await choose("Mine");
    await act(async () => arrive());
    expect(said()).toContain("Link copied. It opens “Other”, not the plan you see now.");
    expect(saved).toHaveLength(2);
  });

  it("says when it failed, and tries again", async () => {
    answerToSave = async () => Promise.reject(new TypeError("Failed to fetch"));
    await openAt(myPlan);
    await click("Copy link");
    expect(said()).toContain("The link could not be made. Your plan is still here.");
    answerToSave = async () => Response.json({ detail: "Too many builds were saved today. Try again tomorrow." }, { status: 429 });
    await click("Try again");
    expect(said()).toContain("Too many builds were saved today. Try again tomorrow.");
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy link" })).toHaveFocus();
  });

  it("shows the link when the browser does not copy it", async () => {
    copied.mockRejectedValue(new DOMException("Not now", "NotAllowedError"));
    await openAt(myPlan);
    await click("Copy link");
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Link to this plan" });
    expect(field.value).toMatch(/\/tech\?share=uuid-1$/);
    expect(field).toHaveFocus();
    expect(field.selectionEnd).toBe(field.value.length);
  });

  it("saves nothing while nothing is planned", async () => {
    await openAt(`/tech?view=plan&faction=${reed.key}`);
    await click("Copy link");
    expect(said()).toContain("Nothing is planned yet, so there is nothing to share.");
    expect(saved).toEqual([]);
  });
});

describe("a shared plan", () => {
  beforeEach(() => keep("plans", [mine]));

  it("opens in its order, names what is gone, and changes nothing", async () => {
    keep("myGame", { faction: reed });
    await openAt("/tech?share=old");
    // The view of a shared plan is loaded on its own.
    expect(await screen.findByRole("heading", { name: "Bright, for the Lantern Guild" })).toBeInTheDocument();
    expect(screen.getByText("Made on 3 November 2025.")).toBeInTheDocument();
    expect(rows()).toEqual([
      "Era 1 1 technology for 44 Science You start with Rope",
      expect.stringMatching(/^1Ground Lens/),
      expect.stringContaining("Era 2 begins after 44 Science"),
      expect.stringMatching(/^–Endless Wick.*Not for the Lantern Guild/),
      expect.stringContaining("No longer in the game: Keystones"),
      expect.stringContaining("Not found: Candle Making"),
      "Era 3 opens after 1 more technology",
    ]);
    expect(screen.queryByRole("button", { name: /^(Move|Remove|Add) / })).not.toBeInTheDocument();
    expect(plans()).toEqual([mine]);
    expect(saved).toEqual([]);
  });

  it("is kept beside the reader's own, once, and has the link it came with", async () => {
    const router = await openAt("/tech?share=old");
    await click("Keep it");
    expect(router.state.location.search).toBe(`?view=plan&faction=${lantern.key}`);
    expect(screen.getByRole("button", { name: "My plans" })).toHaveFocus();
    expect(plans().map(({ name }) => name)).toEqual(["Bright", "Mine"]);
    expect(plans()[1]).toEqual(mine);
    await act(async () => userEvent.keyboard("{Control>}z{/Control}"));
    expect(plans()).toEqual([mine]);

    await act(async () => router.navigate("/tech?share=old"));
    await click("Keep it");
    expect(screen.getByText("Not found: Candle Making")).toBeInTheDocument();
    await click("Copy link");
    expect(await lastCopied()).toMatch(/share=5a1f0c1e-0000-4000-8000-000000000001$/);
    expect(saved).toEqual([]);

    await act(async () => router.navigate("/tech?share=old"));
    await click("Keep it");
    expect(said()).toContain("You have this plan already: Bright.");
    expect(plans()).toHaveLength(2);
  });

  it("begins in the middle of a game when its link says so, and is kept like that", async () => {
    const router = await openAt("/tech?share=old&known=2");
    expect(screen.getByText("Already researched: 2")).toBeInTheDocument();
    expect(rows()[0]).toMatch(/^Era 2 1 technology for 44 Science/);
    await click("Keep it");
    expect(router.state.location.search).toBe(`?view=plan&faction=${lantern.key}`);
    expect(plans()[0]).toMatchObject({ name: "Bright", known: 2 });
    await click("Copy link");
    expect(await lastCopied()).toMatch(/share=5a1f0c1e-0000-4000-8000-000000000001&known=2$/);

    await act(async () => router.navigate("/tech?share=old"));
    expect(screen.queryByText(/^Already researched/)).not.toBeInTheDocument();
    await click("Keep it");
    // The same order from the beginning is another plan.
    expect(plans().map(({ name }) => name)).toEqual(["Bright 2", "Bright", "Mine"]);
  });

  it("is taken over for the faction of My game, and says what fell out", async () => {
    keep("myGame", { faction: reed });
    await openAt("/tech?share=old");
    await click("Copy for my faction");
    expect(plans()[0]).toMatchObject({ name: "Bright", faction: reed });
    expect(plans()[0].technologies.map(({ name }) => name)).toEqual(["Endless Wick"]);
    expect(said()).toContain(
      "Not for the Reed Folk, so left out: Ground Lens. No longer in the game: Keystones. Not found: Candle Making. You start with Rope.",
    );
    expect(JSON.parse(localStorage.getItem("myGame")!)).toEqual({ faction: reed });
  });

  it("can be the order of a game", async () => {
    await openAt(`/tech?faction=${lantern.key}&order=Tech_Rope+Tech_Lens+Tech_Rope`);
    expect(screen.getByRole("heading", { name: "From your game, as the Lantern Guild" })).toBeInTheDocument();
    expect(screen.getByText("It holds this more than once: Rope. Here it stands once.")).toBeInTheDocument();
    // The game is over: nothing in it is missing, and what came early did come.
    expect(screen.getByText("Ground Lens came before Era 2.")).toBeInTheDocument();
    expect(screen.queryByText(/still missing before/)).not.toBeInTheDocument();
    await click("Keep it");
    expect(plans()[0].name).toBe("Lantern Guild game");
  });

  it("is not kept when there are 50 plans", async () => {
    const all = Array.from({ length: 50 }, (_, index) => ({ ...mine, id: index + 1, name: `Plan ${index + 1}` }));
    keep("plans", all);
    await openAt("/tech?share=old");
    await click("Keep it");
    expect(said()).toContain("There are 50 plans. Delete one first.");
    expect(plans()).toEqual(all);
  });

  it("names its technologies when the game has no such faction", async () => {
    shared = { ...build, selectedFaction: "Millers", faction: undefined };
    await openAt("/tech?share=old");
    expect(screen.getByRole("heading", { name: "Bright, for “Millers”" })).toBeInTheDocument();
    expect(screen.getByText("The game has no faction “Millers” today, so there are no prices.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ground Lens" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Keep it" })).not.toBeInTheDocument();
  });

  it.each(["other", "none"])("is not there behind the link %s", async (link) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const router = await openAt(`/tech?share=${link}`);
    expect(screen.getByText(/^There is no plan with this link/)).toBeInTheDocument();
    await act(async () => userEvent.click(screen.getByRole("link", { name: "Go to Research" })));
    expect(router.state.location.search).toBe("");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
