import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { customFaction } from "@/game/answers/customFaction";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";
import type { Ref } from "@/game/types";
import "./CustomIndex"; // the page loads it when the tab is opened, and no test waits for that

let answer: CustomFactionAnswer;
const scrolled = vi.fn<(element: Element) => void>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  scrolled.mockReset();
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled(this);
  };
  answer = structuredClone(customFaction);
  vi.stubGlobal("fetch", async (address: string) => {
    const answers: Record<string, unknown> = { "/info": info, "/factions": factions, "/custom-faction": answer };
    return Response.json(answers[address.replace("/api/game", "")]);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await screen.findByRole("heading", { level: 1 });
  await act(async () => undefined);
  return router;
}

const press = (target: Element) => act(async () => userEvent.click(target));
const page = () => within(screen.getByRole("main"));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const table = () => within(page().getByRole("table", { name: "Traits for a custom faction" }));
const rowOf = (name: string) => table().getByRole("rowheader", { name: new RegExp(`^${name}`) }).closest("tr")!;
const cellsOf = (name: string) => [...rowOf(name).children].map(wordsOf);
const names = () => table().getAllByRole("rowheader").flatMap((name) => wordsOf(name.querySelector("th > strong > a")) ?? []);
const headings = () => table().getAllByRole("rowheader").filter((one) => one.getAttribute("scope") === "rowgroup").map(wordsOf);

const listed = "/factions?view=custom";
const trait = (name: string): TraitForSale => answer.groups.flatMap(({ traits }) => traits).find((one) => one.trait.ref.name === name)!;
const affinity = (index: number): Ref => answer.affinities[index].faction;

describe("the traits for a custom faction", () => {
  it("stand in the groups of the game, with all that they do, close and cost", async () => {
    await openAt("/factions");
    await press(page().getByRole("link", { name: "Custom faction" }));
    await page().findByRole("table");
    expect(headings()).toEqual([
      "Kitchen 3 no faction of the game begins with one",
      "School 2 you start with it; without the trait you research it",
      "Owl Court 2 for any affinity",
      "Reed Folk 1 1 only for the Reed Folk, the others for any affinity",
    ]);
    expect(cellsOf("No Lamps")).toEqual([
      "No Lamps",
      "It is dark at home.Closes for the whole game: Lamp Post, Soup Kitchen",
      "",
      "Lantern Guild: cannot have itNot with Rope at Once",
      "−5 points",
    ]);
    expect(cellsOf("Heavy Boots")[1]).toContain("−2 Songs on Dancers+4 Moss per open Window");
    expect(cellsOf("Borrowed Stare").slice(2)).toEqual(["Owl Court", "Already yours with the Owl Court", "20 points"]);
    expect(cellsOf("A Chair at the Top")[2]).toBe("No faction");
  });

  it("say what is left for them, as far as anybody knows", async () => {
    await openAt(listed);
    expect(page().getByText(/^Custom faction: 60 points/).closest("p")).toHaveTextContent(
      "Custom faction: 60 points. An affinity costs 10 to 20, Units 10, a Battle Affinity 10. " +
        "If the game counts them all, 20 to 30 points are left for traits. Not yet seen in the game. " +
        "A drawback costs points too. Only No Lamps gives points back.",
    );
  });

  it("say why an affinity cannot have one, and the shorter side of it", async () => {
    await openAt(listed);
    expect(cellsOf("Rope at Once")[3]).toBe("Reed Folk: researches it in Era 1Not with No Lamps");
    expect(cellsOf("Twin Mirrors")[3]).toBe("Owl Court: never has it");
    expect(cellsOf("Rushes")[3]).toBe("Only with the Reed Folk");
  });

  it("name the only affinity that can have one where most of them cannot", async () => {
    trait("Twin Mirrors").notWithAffinity = [
      { affinity: affinity(1), why: "later", era: 2 },
      { affinity: affinity(2), why: "later", era: 2 },
    ];
    await openAt(listed);
    expect(cellsOf("Twin Mirrors")[3]).toBe("Only with the Lantern GuildAny other: researches it in Era 2");
  });

  it("say when an affinity researches something else of the same name", async () => {
    trait("Twin Mirrors").notWithAffinity = [
      { affinity: affinity(1), why: "ownVersion", era: 1 },
      { affinity: affinity(2), why: "later", era: 1 },
    ];
    await openAt(listed);
    expect(cellsOf("Twin Mirrors")[3]).toBe(
      "Only with the Lantern GuildOwl Court: cannot start with it, researches a version of its own in Era 1Reed Folk: researches it in Era 1",
    );
  });

  it("say what the technology brings that they give", async () => {
    await openAt(listed);
    expect(cellsOf("Rope at Once")[1]).toContain("Unlocks Soup Kitchen, Dim the Lamps");
    expect(within(rowOf("Rope at Once")).getByRole("link", { name: "Soup Kitchen" })).toBeInTheDocument();
  });

  it("say when only their words close something, and who closes it", async () => {
    await openAt(listed);
    expect(cellsOf("Heavy Boots")[1]).toContain(
      "The game adds “Unable to build Lamp Post”, but in the file only the affinity of the Reed Folk closes it. With another affinity: Not known.",
    );
  });

  it("say when only a few factions could have what they close", async () => {
    trait("No Lamps").closes[0].onlyFor = [affinity(1)];
    await openAt(listed);
    expect(cellsOf("No Lamps")[1]).toContain("Lamp Post (only the Owl Court have it), Soup Kitchen");
  });

  it("can be searched by all that they say, and by the factions", async () => {
    await openAt(listed);
    await act(async () => userEvent.type(page().getByRole("searchbox"), "songs"));
    expect(names()).toEqual(["Heavy Boots"]);
    expect(page().getByText("1 of 8 traits")).toBeInTheDocument();
    await act(async () => userEvent.clear(page().getByRole("searchbox")));
    await act(async () => userEvent.type(page().getByRole("searchbox"), "soup"));
    expect(names()).toEqual(["No Lamps", "Rope at Once"]);
  });

  it("stand in one list by their points, and in their groups again after the third press", async () => {
    const router = await openAt(listed);
    const points = () => table().getByRole("button", { name: /Points/ });
    await press(points());
    expect(names().slice(0, 3)).toEqual(["No Lamps", "Rushes", "Heavy Boots"]);
    expect(wordsOf(rowOf("Rushes").querySelector("th"))).toBe("Rushes Reed Folk");
    expect(router.state.location.search).toBe("?view=custom&sort=points");
    await press(points());
    expect(names()[0]).toBe("Borrowed Stare");
    await press(points());
    expect(headings()).toHaveLength(4);
  });

  it("have a place that a link can open", async () => {
    await openAt(`${listed}&open=Trait_AtOnce`);
    expect(scrolled.mock.lastCall?.[0]).toBe(document.getElementById("Trait_AtOnce"));
    expect(rowOf("Rope at Once")).toHaveAttribute("aria-current", "true");
    await press(within(rowOf("Rope at Once")).getByRole("link", { name: "No Lamps" }));
    expect(rowOf("No Lamps")).toHaveAttribute("aria-current", "true");
  });

  it("say so when a link opens one that is not here", async () => {
    await openAt(`${listed}&open=Trait_Sleepy`);
    expect(page().getByText(/^Sleepy says how the computer plays/)).toBeInTheDocument();
  });

  it("say so when a link opens one that is gone", async () => {
    await openAt(`${listed}&open=Trait_Gone`);
    expect(page().getByText(/^The trait of this address is not in the game/)).toBeInTheDocument();
  });
});

describe("what else a player chooses", () => {
  const cells = (name: string) =>
    [...page().getByRole("rowheader", { name }).closest("tr")!.children].map(wordsOf);

  it("is an affinity, the Units and a Battle Affinity, each with its price and what goes with it", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Affinity, Units and what else you choose" }));
    expect(cells("Lantern Guild")).toEqual([
      "Lantern Guild",
      "20 points. Lantern Guild keeps the Flame light on.Its only Units: Lamp Crew",
      "Lamp Crew, 10 points",
      "Night Eyes, 10 pointsThey see you first.",
    ]);
    expect(cells("Owl Court")[1]).toContain("15 points. Brings Stare, so you cannot buy Borrowed Stare.");
    expect(page().getByRole("link", { name: "Stare" })).toBeInTheDocument();
    expect(cells("Reed Folk")[1]).toBe(
      "10 points. The Reed Folk cannot shout.+2 Songs at DuskThe game does not show this:+1 Damp if it rainsIts only Units: Bird Crew",
    );
    expect(cells("Reed Folk")[2]).toBe("Bird Crew, 10 pointsOnly with the affinity of the Reed Folk");
    expect(page().getByRole("link", { name: "Bird Crew" })).toHaveAttribute("href", "/units?faction=Faction_Reed");
  });

  it("is a population, and no quests", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Affinity, Units and what else you choose" }));
    const populations = page().getByRole("link", { name: "Populations" });
    expect(populations.closest("p")).toHaveTextContent("You choose one of 2 Populations, and none costs a point. You also choose a Leader.");
    expect(page().getByText("Nobody tells a story about you.")).toBeInTheDocument();
    expect(page().getByText("Whether you can choose it is Not known.").closest("section")).toHaveTextContent("Late Prize, 10 points");
  });
});
