import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { cities as backendAnswer } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import type { Building, BuildingLine, CitiesAnswer, Yield } from "@/game/cityTypes";
import { forgetAll } from "@/game/load";
import type { YieldKind } from "@/game/types";
import CitiesPage from "./CitiesPage";

const [lantern, owl, reed] = info.majorFactions.map(({ kind, key, name }) => ({ kind, key, name }));
const torch = backendAnswer.districts.find(({ building }) => building.ref.name === "Reed Torch")!.building.ref;
const pictures: Partial<Record<YieldKind, string>> = { dust: "DustColored", food: "FoodColored", industry: "IndustryColored" };

/** A line such as "+3 Dust per Moth", and what the backend reads from it. */
function gives(amount: number, of: YieldKind, when = "", districts: BuildingLine["districts"] = []) {
  const effect: BuildingLine = { text: [{ text: `+${amount} ` }, { text: ` ${of} ${when}`.trimEnd(), icon: pictures[of] }], districts };
  const read: Yield = { of, amount, ...(when && { when }), districts };
  return { effect, read };
}

/** An improvement that everybody can build from the second Era on. */
function improvement(name: string, lines: ReturnType<typeof gives>[], rest: Partial<Building> = {}): Building {
  return {
    ref: { kind: "improvement", key: `Improvement_${name}`, name },
    era: 2,
    eraByFaction: [],
    onlyFor: [],
    limit: "onePerCity",
    costs: [{ purpose: "build", amount: 1200, currency: { kind: "term", key: "GameIndustry", name: "Labour" } }],
    yields: lines.map((line) => line.read),
    saves: [],
    effects: lines.map((line) => line.effect),
    givesUnits: [],
    sources: [{ way: "technology", from: { kind: "technology", key: "Tech_Lens", name: "Ground Lens" }, era: 2, sometimes: false, onlyFor: [] }],
    ...rest,
  };
}

const shrine = improvement("Moth Shrine", [gives(2, "industry"), gives(5, "dust")]);
const vault = improvement("Wax Vault", [gives(9, "dust"), gives(1, "food")]);
const arcade = improvement("Arcade", [gives(30, "dust", "per War")]);
const reeds = improvement("Reed Barn", [gives(4, "dust", "on Reed Torch", [torch])]);
const more = (...improvements: Building[]): CitiesAnswer => ({
  ...backendAnswer,
  improvements: [...backendAnswer.improvements, ...improvements],
});

let answer: CitiesAnswer;
beforeEach(() => {
  forgetAll();
  localStorage.clear();
  answer = backendAnswer;
  vi.stubGlobal("fetch", async (path: string) => Response.json(path === "/api/game/info" ? info : answer));
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/cities", element: <CitiesPage /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  return router;
}

const click = (target: Element) => act(async () => userEvent.click(target));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const table = () => screen.getByRole("table");
const wordsOf = (element: Element) => element.textContent?.replaceAll("\u00a0", " ").replaceAll("  ", " ");
/** Every line of the table as a reader sees it: headings, and the rows under them. */
const lines = () => within(table()).getAllByRole("row").slice(1).map(wordsOf);
const row = (name: string) => wordsOf(within(table()).getByRole("button", { name }).closest("tr")!);
const count = () => document.querySelector("main [aria-live]")?.textContent;
const inspector = () => within(screen.getByRole("complementary", { name: "City inspector" }));
const section = (title: string) => wordsOf(inspector().getByRole("heading", { name: title }).closest("section")!)?.slice(title.length);

describe("the list of improvements", () => {
  it("has the Eras under each other, and one row for a building and the version of one faction", async () => {
    await openAt("/cities");
    expect(lines()).toEqual([
      "Era 1",
      "Soup Kitchen-1 Supper eaten · +2 Songs" +
        "Reed Folk: +15% Soup in this City · +2 Copper on Reed Torch · +1 Night Honey on Empire · -15% Copper cost on Lamp Posts Districts" +
        " instead of -1 Supper eaten · +2 Songs" +
        "80 LabourUnlocked by Rope",
      "With a Population",
      "Long PerchOne per Empire · Not for Reed Folk2 Drifters, once65 LabourUnlocked by Night Owls Population",
    ]);
    expect(count()).toBe("3 of 3 improvements");
  });

  it("shows a faction only its own version", async () => {
    await openAt(`/cities?faction=${reed.key}`);
    expect(row("Soup Kitchen")).toBe(
      "Soup Kitchen+15% Soup in this City · +2 Copper on Reed Torch · +1 Night Honey on Empire and 1 moreNo priceFrom the start",
    );
    expect(within(table()).getByRole("img", { name: "Only Reed Folk" })).toBeInTheDocument();
    expect(lines().at(-1)).toBe("1 more need a foreign Population");
  });

  it("starts with the newest Era of those that are asked for", async () => {
    answer = more(shrine);
    await openAt(`/cities?faction=${lantern.key}&era=2`);
    expect(lines().filter((line) => line?.startsWith("Era"))).toEqual(["Era 2", "Era 1"]);
    expect(count()).toBe("3 of 4 improvements, 1 with no fixed Era");
  });

  it("looks for words also outside the faction, and says so", async () => {
    await openAt(`/cities?faction=${lantern.key}&q=honey`);
    expect(screen.getByRole("status")).toHaveTextContent("honey: not for the Lantern Guild, shown from all improvements");
    expect(row("Soup Kitchen")).toContain("Not for Lantern Guild");
  });
});

describe("Helps with", () => {
  it("shows what gives a yield: always and most first, then what depends on something, then what only saves", async () => {
    answer = more(shrine, vault, arcade, improvement("Moth Trap", [], { saves: ["dust"] }));
    await openAt("/cities");
    await click(button("Dust"));
    expect(button("Dust")).toHaveAttribute("aria-pressed", "true");
    expect(lines().map((line) => line?.replace(/1,200.*/, ""))).toEqual([
      "Era 1",
      expect.stringMatching(/^Soup Kitchen\+2 Copper on Reed Torch · -15% Copper cost on Lamp Posts Districts · \+15% Soup/),
      "Era 2",
      "Wax Vault+9 dust · +1 food",
      "Moth Shrine+5 dust · +2 industry",
      "Arcade+30 dust per War",
      "Saves Dust",
      "Moth TrapNothing",
    ]);
    await click(button("Dust"));
    expect(count()).toBe("7 of 7 improvements");
  });

  it("leaves out what a faction has no use for, and what needs Districts it cannot have", async () => {
    answer = more(vault, reeds);
    await openAt(`/cities?faction=${owl.key}`);
    expect(screen.queryByRole("button", { name: "Food" })).not.toBeInTheDocument();
    expect(row("Wax Vault")).toMatch(/^Wax Vault\+9 dust1,200/);
    expect(row("Reed Barn")).toMatch(/^Reed BarnNothing for the Owl Court/);
    await click(button("Dust"));
    expect(count()).toBe("1 of 5 improvements");

    await click(button("Wax Vault"));
    expect(section("Gives")).toBe("+9 dust+1 foodof no use to the Owl Court");
  });

  it("says when nothing helps yet, and shows the later Eras", async () => {
    answer = more(vault);
    await openAt(`/cities?faction=${lantern.key}&era=1&helps=dust`);
    expect(screen.getByText(/Nothing the Lantern Guild can have by Era 1 helps with Dust\./)).toBeInTheDocument();
    await click(button("Show later Eras"));
    expect(row("Wax Vault")).toContain("+9 dust");
  });
});

describe("the inspector", () => {
  it("is closed until a name is pressed", async () => {
    answer = more(shrine);
    const router = await openAt("/cities");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Unlocked by" })).toBeInTheDocument();

    await click(button("Moth Shrine"));
    expect(router.state.location.search).toBe("?open=Improvement_Moth+Shrine");
    expect(inspector().getByText("Era 2 · one in each City")).toBeInTheDocument();
    expect(section("Unlocked by")).toBe("Technology: Ground Lens · Era 2");
    // The inspector says it now.
    expect(screen.queryByRole("columnheader", { name: "Unlocked by" })).not.toBeInTheDocument();

    await click(button("Close inspector"));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(button("Moth Shrine")).toHaveFocus();
  });

  it("leads from a building to the version of a faction, and back", async () => {
    await openAt("/cities?open=Improvement_Soup");
    expect(section("Unlocked by")).toContain("Technology: Rope · Era 1");
    await click(inspector().getByRole("button", { name: "Reed Folk" }));
    expect(inspector().getByText(/^Only Reed Folk/)).toBeInTheDocument();
    expect(section("Unlocked by")).toBe("Nothing: it is there from the start");
    await click(inspector().getByRole("button", { name: "← Back" }));
    expect(inspector().getByText("Era 1 · one in each City")).toBeInTheDocument();
  });

  it("says that a building is gone from the game", async () => {
    await openAt("/cities?open=Improvement_Bakery");
    expect(inspector().getByText("This building is not in the current game data.")).toBeInTheDocument();
  });
});
