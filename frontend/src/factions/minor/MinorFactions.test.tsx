import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { minorFaction } from "@/game/answers/minorFaction";
import { units } from "@/game/answers/units";
import type { FactionsAnswer, MinorFactionAnswer } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";
import type { Ref } from "@/game/types";

let list: FactionsAnswer;
let marshChoir: MinorFactionAnswer;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  list = structuredClone(factions);
  marshChoir = structuredClone(minorFaction);
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/info") return Response.json(info);
    if (path === "/units") return Response.json({ ...units, units: [] });
    return Response.json(path === "/factions" ? list : marshChoir);
  });
});

afterEach(() => vi.unstubAllGlobals());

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
const rows = () => page().getAllByRole("row").map((row) => [...row.children].map(wordsOf));
const names = () => rows().flatMap(([name, ...rest]) => (rest.length > 0 ? name : [])).slice(1);
/** What stands beside a name. */
const beside = (name: string) => wordsOf(page().getByText(name, { selector: "dt" }).closest("div")?.querySelector("dd"));
const ref = (kind: Ref["kind"], name: string): Ref => ({ kind, key: name, name });
const playing = (key: string, name: string) => localStorage.setItem("myGame", JSON.stringify({ faction: { key, name } }));

const listed = "/factions?view=minor";

describe("the list of the minor factions", () => {
  it("says what each one gives, those that attack nobody first", async () => {
    Object.assign(list.minor[1], { units: [ref("unit", "Drummer"), ref("unit", "Mighty Drummer")], unitClasses: [ref("unitClass", "Drums")] });
    await openAt("/factions");
    await press(page().getByRole("link", { name: "Minor factions" }));
    expect(rows()).toEqual([
      ["Minor faction", "As your Protectorate", "Each of its people", "With 2 in your empire", "Its units"],
      ["Gentle 1 Opens the door."],
      ["Marsh Choir", "+4 Songs", "+2 Songs", "+1 Lamp Cap", ""],
      ["Grumpy 1 Does not."],
      ["Bog Drummers", "+2 Noise", "−1 Copper on Reed Torch+2 Naps on LoafersWhat it eats is not known", "With 6+1 Lamp Cap", "DrummerDrums"],
    ]);
    expect(page().getByText(/Each of their people/).parentElement).toHaveTextContent(
      "Each of their people eats 8 Soup each turn.Not every faction feeds them: with the Lantern Guild each eats nothing, with the Owl Court " +
        "each costs as much Copper instead and with the Reed Folk each turns into Copper. “on Loafers”: only while it works as one." +
        "“Quiet Villages” counts only the Villages of the same minor faction.",
    );
    expect(page().getByText("2 minor factions")).toBeInTheDocument();
  });

  it("says under the row what else it gives, and leads to its page", async () => {
    const router = await openAt(listed);
    await press(page().getByRole("button", { name: "Marsh Choir" }));
    expect(router.state.location.search).toBe("?view=minor&open=Minor_Marsh");
    const details = within(await page().findByRole("region", { name: "Minor faction details" }));
    const section = (title: string) => wordsOf(details.getByRole("heading", { name: title }).closest("section"));
    expect(section("Long Perch")).toBe("Long Perch65 LabourGives 2 Drifters, once");
    expect(section("With 6 Night Owls")).toBe("With 6 Night Owls5 for the Lantern GuildOpens Long Perch");
    expect(section("Its Elder in your Council")).toContain("Mother Midge, Oil for All");
    expect(details.getByRole("link", { name: "The page of the Marsh Choir" })).toHaveAttribute("href", "/factions/Minor_Marsh");
  });

  it("can be only those that meet strangers in one way", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Filters" }));
    await press(page().getByRole("button", { name: "Grumpy 1" }));
    expect(names()).toEqual(["Bog Drummers"]);
    expect(page().getByRole("heading", { level: 1, name: "1 of 2 minor factions" })).toBeInTheDocument();
  });

  it("finds what the table says, and says when there is nothing", async () => {
    const router = await openAt(`${listed}&q=songs`);
    expect(names()).toEqual(["Marsh Choir"]);
    expect(page().getByText("1 of 2 minor factions")).toBeInTheDocument();

    await press(page().getByRole("button", { name: "Filters 1" }));
    const box = page().getByRole("searchbox", { name: "Search minor factions and what they give" });
    await act(async () => userEvent.clear(box));
    await act(async () => userEvent.type(box, "grumpy naps"));
    expect(names()).toEqual(["Bog Drummers"]);

    await act(async () => userEvent.type(box, "x"));
    expect(page().getByText('No minor faction matches "grumpy napsx".')).toBeInTheDocument();
    await press(page().getByRole("button", { name: "Take all filters off" }));
    expect(names()).toHaveLength(2);
    expect(router.state.location.search).toBe("?view=minor");
    expect(page().getByText("2 minor factions")).toHaveFocus();
  });

  it.each([
    ["mighty drummer", "Bog Drummers"],
    ["labour", "Marsh Choir"],
  ])("finds units, and what a price is paid in: %s", async (words, name) => {
    list.minor[1].units = [ref("unit", "Drummer"), ref("unit", "Mighty Drummer")];
    await openAt(`${listed}&q=${words}`);
    expect(names()).toEqual([name]);
  });

  it("says once what it takes to get one, as long as it is the same for all", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "What it takes to get one, the same for all 2" }));
    expect(beside("Assimilation")).toContain("The first is free, then 20 Say, 40, 60 …");
    expect(page().getAllByRole("term")).toHaveLength(6);
  });

  it("leaves that to their own pages where it is not", async () => {
    delete list.sameForAll.joining;
    await openAt(listed);
    expect(page().queryByRole("button", { name: /What it takes/ })).toBeNull();
    expect(names()).toHaveLength(2);
  });

  it.each([
    ["Faction_Owl", "Owl Court", "Owl Court: You can neither bribe nor parley. You have no Protectorate Slot, unless you win the Deed First Light."],
    ["Faction_Reed", "Reed Folk", "Reed Folk: Other people cannot live in your cities."],
  ])("says what the faction of the reader cannot do: %s", async (key, name, words) => {
    playing(key, name);
    await openAt(listed);
    expect(page().getByText(/You can neither|in your cities/)).toHaveTextContent(words);
  });

  it.each([
    ["Faction_Lantern", "eats nothing with the Lantern Guild (Embers)."],
    ["Faction_Owl", "costs 8 Copper each turn with the Owl Court."],
    ["Faction_Reed", "turns into Copper with the Reed Folk (Moss Beds)."],
  ])("says what their people need with the faction of the reader: %s", async (key, words) => {
    playing(key, "Mine");
    await openAt(listed);
    expect(page().getByText(/Each of their people/)).toHaveTextContent(`Each of their people ${words}`);
  });

  it("counts for the faction of the reader, which may need fewer", async () => {
    list.minor[0].populations[0].collection.shift();
    playing("Faction_Lantern", "Lantern Guild");
    await openAt(listed);
    expect(rows()[0][3]).toBe("With 5 in your empire");
    expect(page().queryByText(/You can|in your cities/)).toBeNull();
  });
});

describe("the page of a minor faction", () => {
  it("says how it meets strangers, what it gives and what it takes", async () => {
    await openAt("/factions/Minor_Marsh");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Marsh Choir");
    expect(page().getByText("A minor faction, gentle")).toBeInTheDocument();
    expect(page().getByText(/Opens the door/).closest("p")).toHaveTextContent("Opens the door. Brings a cup.");
    expect(page().queryByText(/City beside them/)).toBeNull();

    expect(beside("As your Protectorate")).toBe("Evensong+4 Songs");
    expect(page().getByText(/^A bonus you have reached/)).toHaveTextContent(/Not every faction feeds them: with the Lantern Guild each eats nothing, /);
    expect(beside("Each of its people")).toBe("+2 SongsEats 8 Soup each turn");
    expect(beside("With 2 in your empire")).toBe("+1 Lamp Cap");
    expect(beside("With 6 in your empire")).toBe("Opens Long Perch (65 Labour)Gives 2 Drifters, once");
    expect(page().getByText("With 6 in your empire")).toHaveTextContent("With 6 in your empire 5 for the Lantern Guild");
    expect(beside("Its Elder in your Council")).toBe(
      "Mother Midge, Oil for All+5 Warm Nights+3 Copper on Reed Torch−10% Soup consumptionAs a partner, like every Elder:+3 SongsComes with the Protectorate.",
    );
    expect(page().queryByRole("heading", { name: /^Its units/ })).not.toBeInTheDocument();
    expect(page().getByRole("heading", { name: "Lore" }).closest("section")).toHaveTextContent("Nobody has heard them twice.");
  });

  it("says for the faction of the reader what its people need, and what is not known about its Elder", async () => {
    marshChoir.alliance[0].effects[0].text = [{ text: "+4 Songs per Quiet Villages" }];
    marshChoir.elder.comesWithIt = false;
    playing("Faction_Owl", "Owl Court");
    await openAt("/factions/Minor_Marsh");
    expect(beside("Each of its people")).toBe("+2 SongsCosts 8 Copper each turn with the Owl Court");
    expect(page().queryByText(/Not every faction feeds them/)).toBeNull();
    expect(beside("As your Protectorate")).toBe("Evensong+4 Songs per Quiet Villages“Quiet Villages” counts only the Villages of the same minor faction.");
    expect(beside("Its Elder in your Council")).toContain("How you get one: Not known");
  });

  it("says each way to get it, with its price and who cannot take it", async () => {
    await openAt("/factions/Minor_Marsh");
    expect(beside("By its quest")).toBe(
      "The Third Voice. Free, and pacifies all its Villages in the Territory. Parley with one of them to get it. If you attack one, the quest fails. " +
        "If you bribe or destroy one there yourself, it ends.",
    );
    expect(beside("By a bribe")).toBe(
      "Pacifies one Village and gives you one of its units. 40 Copper in Era 1, 30 more in each later Era, 10 more for each Village bribed before." +
        "25% less with Sweet Talk, from Quest A Lost Slipper (only for the Reed Folk)25% less with Twin Mirror, Era 3 (only for the Lantern Guild)" +
        "Free for the Reed Folk where Copper has reached the VillageIdle Hum, a skill of the Heroes Ember (Lantern Guild), Old Pike: +1 Range on everybody",
    );
    expect(beside("By force")).toBe(
      "Pacifies one Village: attack it, then rebuild it from a City. That is only possible in your own Territories. " +
        "It costs 50 Labour in Era 1, 50 more in each later Era. The only way for the Owl Court: they can neither bribe nor parley." +
        "Free with Sweet Talk, from Quest A Lost Slipper (only for the Reed Folk)",
    );
    expect(beside("Assimilation")).toBe(
      "The first is free, then 20 Say, 40, 60 …You get its trait, its units, and its people: one for each pacified Village." +
        "Free with Embers (only for the Lantern Guild)",
    );
    expect(beside("A free Protectorate Slot")).toBe(
      "Each one takes a slot. You get them:1 from the start (not for the Owl Court)2 with Sweet Talk (only for the Reed Folk)" +
        "1 with Twin Mirror, Era 3 (only for the Lantern Guild)1 with the Deed First Light: Be the first to light 12 Beacons.",
    );
    expect(beside("Who cannot have its people")).toBe("They cannot live in the cities of the Reed Folk (Whispers).");
    expect(page().getByText("Prices are the same for all 2 minor factions.")).toBeInTheDocument();
  });

  it("does not make up a price that is not known", async () => {
    marshChoir.joining.prices = [];
    list.winningOver.rebuilding = null;
    list.winningOver.cannotBribe.push(ref("majorFaction", "Moth"));
    delete list.sameForAll.joining;
    await openAt("/factions/Minor_Marsh");
    expect(beside("By a bribe")).toContain("What it costs is not known. Not for the Moth.");
    expect(beside("By force")).toContain("What it costs is not known.");
    expect(beside("Assimilation")).toContain("What it costs is not known.");
    expect(page().queryByText(/Prices are the same/)).toBeNull();
  });

  it("shows what its units become, and the Hero that only one faction can get", async () => {
    const unit = (name: string, more: Partial<MinorFactionAnswer["units"][number]>) => ({
      ref: ref("unit", name), unitClass: ref("unitClass", "Singer"), tier: 1, health: 90, fromTheStart: false, ...more,
    });
    marshChoir.units = [unit("Alto", {}), unit("High Alto", { era: 3, health: null, evolvesFrom: ref("unit", "Alto") })];
    const hero = { faction: marshChoir.ref, heroClass: "Healer", unitClass: ref("unitClass", "Singer"), health: 9, traits: [] };
    const way = { sometimes: false, onlyFor: [] };
    marshChoir.heroes = [
      { ...hero, ref: ref("hero", "Bass"), sources: [{ ...way, way: "market" }, { ...way, way: "draw" }] },
      { ...hero, ref: ref("hero", "Tenor"), sources: [{ ...way, way: "quest", from: ref("quest", "A Low Note"), onlyFor: [ref("majorFaction", "Reed Folk")] }] },
    ];
    await openAt("/factions/Minor_Marsh");
    const table = within(page().getByRole("table", { name: "Units" }));
    expect(table.getAllByRole("cell").map(wordsOf)).toEqual(["90", "", "", "", "no fixed Era", "High Alto, Health not known, Era 3"]);
    expect(beside("Its Heroes")).toBe("Bass, Healer, SingerTenor, Healer, Singer, only for the Reed Folk, Quest A Low Note");
  });

  it("has the other minor factions beside it, and places that other pages lead to", async () => {
    const router = await openAt("/factions/Minor_Bog#population");
    expect(page().getByText(/City beside them/)).toHaveTextContent("Whether a City beside them is safe: Not known");
    expect(document.activeElement).toHaveTextContent("Each of its people");
    const others = within(screen.getByRole("navigation", { name: "Factions" }));
    expect(others.getAllByRole("link").map(wordsOf)).toEqual([
      "All minor factions", "Marsh Choir", "Bog Drummers", "What you get", "What it takes", "Lore", "Major factions", "Treaties", "Custom faction",
    ]);
    expect(others.getByRole("link", { name: "Bog Drummers" })).toHaveAttribute("aria-current", "page");
    const contents = within(screen.getByRole("navigation", { name: "On this page" }));
    expect(contents.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["#gets", "#takes", "#lore"].map((place) => `/factions/Minor_Bog${place}`));

    await press(others.getByRole("link", { name: "All minor factions" }));
    expect(router.state.location.pathname + router.state.location.search).toBe(listed);
  });
});
