import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { build } from "@/game/answers/build";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as backendAnswer } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import type { Technology } from "@/game/technologyTypes";
import "./planCsv"; // the page loads it at the press, and no test waits for that
import TechnologiesPage from "./TechnologiesPage";

const lantern = { key: "Faction_Lantern", name: "Lantern Guild" };
const rope = backendAnswer.technologies.find(({ ref }) => ref.name === "Rope")!;
const lens = backendAnswer.technologies.find(({ ref }) => ref.name === "Ground Lens")!;
const post = cities.districts.find(({ building }) => building.ref.key === "District_Post")!.building.ref;

const technology = (name: string, parts: Partial<Technology>): Technology => ({
  ...rope,
  ref: { ...rope.ref, key: name, name },
  unlocks: [],
  effects: [],
  gives: [],
  sources: [],
  ...parts,
});
const opens = (...things: (typeof post)[]): Partial<Technology> => ({ unlocks: things.map((thing) => ({ opens: "build", thing })) });
const field = { ...post, key: "District_Field", name: "Field" };
const answer = {
  ...backendAnswer,
  technologies: [
    ...backendAnswer.technologies.filter((one) => one !== rope),
    { ...rope, sources: [] },
    technology("Fields", { ...opens(field), sources: [{ way: "trait", sometimes: false, onlyFor: [] }] }),
    technology("Posts", opens(field, post)),
    technology("Posts again", opens(post)),
    technology("Öl, “fine”", { effects: [{ text: [{ text: "+3 " }, { icon: "DustColored", text: " Copper" }] }], gives: [{ dust: "7" }] }),
    technology("Others' perch", { ...opens({ ...post, key: "District_Torch", name: "Reed Torch" }), onlyFor: [info.majorFactions[2]] }),
  ],
};
const planned = ["Öl, “fine”", rope.ref.key, "Posts", "Posts again", lens.ref.key, "Others' perch", "=1+1"];

let answers: Record<string, unknown>;
let files: { name: string; text: Promise<string> }[];

beforeEach(() => {
  forgetAll();
  files = [];
  answers = {
    "/api/game/technologies": answer,
    "/api/game/cities": cities,
    "/api/game/info": info,
    "/api/game/units": units,
    "/api/builds/old": { ...build, faction: { kind: "majorFaction", ...lantern }, technologies: [{ stored: rope.ref.key, technology: rope.ref }] },
  };
  const technologies = planned.map((key) => ({ key, name: key }));
  localStorage.setItem("plans", JSON.stringify([{ id: 1, name: "Mine", faction: lantern, technologies }]));
  vi.stubGlobal("fetch", async (path: string) => (path in answers ? Response.json(answers[path]) : new Response(null, { status: 503 })));
  // jsdom saves no files.
  let last: Blob;
  URL.createObjectURL = (blob) => {
    last = blob as Blob;
    return "blob:file";
  };
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    files.push({ name: this.download, text: last.text() });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

// The page loads the one when it is opened, and the other once the list stands. No test waits for that.
beforeAll(() => Promise.all([import("./PlanView"), import("./OpenedTechnology")]));

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/tech", element: <TechnologiesPage /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  return router;
}

const plan = `/tech?view=plan&faction=${lantern.key}`;
const click = (element: Element) => act(async () => userEvent.click(element));
const wordsOf = (element: Element) => element.textContent?.replace(/\s+/g, " ").trim();
const tabs = () => within(screen.getByRole("navigation", { name: "Lists of the plan" })).getAllByRole("link");
const rows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map(wordsOf));
async function download() {
  await click(screen.getByRole("button", { name: "Save as CSV" }));
  const { name, text } = files.at(-1)!;
  return { name, lines: (await text).replace("\uFEFF", "").trimEnd().split("\r\n") };
}

describe("What a plan gives", () => {
  it("counts each thing once, and nothing that the faction has from the start or cannot have", async () => {
    const router = await openAt(plan);
    expect(tabs().map(wordsOf)).toEqual(["Technologies (5)", "Improvements (1)", "Districts (1)", "Units (1)"]);
    await click(tabs()[2]);
    expect(router.state.location.search).toContain("list=districts");
    // The first technology that opens it stands there.
    expect(rows()).toEqual([
      [
        "Lamp Post",
        "1",
        "Posts",
        expect.stringMatching(/^\+4 Copper per Level.*Each\s*Bog \+1 Food.*First\s*Lamp Post −2 Food$/),
        "one per Territory",
        expect.stringMatching(/^from 40 Labour/),
      ],
    ]);
    await click(tabs()[1]);
    expect(rows()).toEqual([["Soup Kitchen", "1", "Rope", "−1 Supper eaten+2 Songs", "one per City", "80 Labour"]]);
    await click(screen.getByRole("button", { name: "Rope" }));
    expect(screen.getByRole("region", { name: "Technology details" })).toHaveTextContent("Rope");
  });

  it("marks the row that was pressed, also when the first one has the same technology", async () => {
    const two = technology("Two", {
      unlocks: ["First", "Second"].map((name) => ({ opens: "build", thing: { kind: "improvement", key: name, name } })),
    });
    localStorage.setItem("plans", JSON.stringify([{ id: 1, name: "Mine", faction: lantern, technologies: [two.ref] }]));
    answers["/api/game/technologies"] = { ...answer, technologies: [...answer.technologies, two] };
    await openAt(`${plan}&list=improvements`);
    const [first, second] = screen.getAllByRole("button", { name: "Two" });
    await click(second);
    expect(second.closest("tr")).toHaveAttribute("aria-current");
    expect(first.closest("tr")).not.toHaveAttribute("aria-current");
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(second).toHaveFocus();
  });

  it("has the names of the units while their values are missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { "/api/game/units": later, ...others } = answers;
    answers = others;
    await openAt(`${plan}&list=units`);
    expect(screen.getByText(/The values of the units could not be loaded/)).toBeInTheDocument();
    expect(rows()[0].slice(0, 3)).toEqual(["Beacon", "2", "Ground Lens"]);
    await click(screen.getByRole("button", { name: "Save as CSV" }));
    expect(files).toEqual([]);
    expect(screen.getByText(/The file could not be made/)).toBeInTheDocument();

    answers = { ...others, "/api/game/units": later };
    await click(screen.getAllByRole("button", { name: "Try again" })[0]);
    expect(screen.queryByText(/The values of the units could not be loaded/)).not.toBeInTheDocument();
    expect(rows()[0].join(" ")).toMatch(/^Beacon 2 Ground Lens .*\d–\d/);
  });

  it.each(["The values of the units could not be loaded.", "The effects of the buildings could not be loaded."])(
    "brings everything back with one press, also beside %s",
    async (words) => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      const all = answers;
      answers = { "/api/game/technologies": answer, "/api/game/info": info };
      await openAt(`${plan}&list=units`);
      expect(screen.getAllByRole("alert")).toHaveLength(2);
      answers = all;
      await click(within(screen.getByText(new RegExp(words))).getByRole("button"));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(rows()[0].join(" ")).toMatch(/\d–\d/);
      await click(tabs()[1]);
      expect(rows()[0]).toContain("80 Labour");
    },
  );

  it("is there for a shared plan too", async () => {
    await openAt("/tech?share=old&list=improvements");
    await screen.findByRole("table"); // the view of a shared plan is loaded on its own
    expect(rows().map(([name]) => name)).toEqual(["Soup Kitchen"]);
    expect((await download()).lines).toHaveLength(2);
  });
});

describe("Save as CSV", () => {
  it("has the order with place, price and sum behind the headings that it always had", async () => {
    await openAt(plan);
    const { name, lines } = await download();
    expect(name).toBe("endless-workshop-lantern-guild-techs-game-9.9.1.csv");
    expect(lines[0]).toBe('"Name","Era","Type","Unlocks","Description","Place","Price","Sum"');
    expect(lines[1]).toMatch(/^"Öl, “fine”",1,"\w+","",/);
    expect(lines[1]).toMatch(/" \+3 Copper; Gives 7 Dust",1,\d+,\d+$/);
    expect(lines[2]).toMatch(/^"Rope",1,"\w+","Build Soup Kitchen; Order: Dim.*; Converter: Wax Works",/);
    // Nobody can research it, so it has no place. And a name from a link is never a formula.
    expect(lines.at(-1)).toBe('" =1+1",,,,,,,');
  });

  it("says how many are known before each one when the plan begins in the middle of a game", async () => {
    await openAt(`${plan}`);
    const known = screen.getByRole("spinbutton", { name: "Already researched" });
    await click(known);
    await act(async () => userEvent.keyboard("2{Enter}"));
    const { lines } = await download();
    expect(lines[0]).toMatch(/"Price","Sum","Already researched"$/);
    expect(lines.slice(1, 3).map((line) => line.split(",").at(-1))).toEqual(["2", "3"]);
  });

  it("has the values of the other lists under the headings that they always had", async () => {
    await openAt(`${plan}&list=improvements`);
    expect(await download()).toEqual({
      name: "endless-workshop-lantern-guild-improvements-game-9.9.1.csv",
      lines: ['"Era","Name","Description Lines","Unique","Cost"', '1,"Soup Kitchen"," -1 Supper eaten; +2 Songs","City","80 Labour"'],
    });
    await click(tabs()[2]);
    expect((await download()).lines).toEqual(['"Era","Name","Description Lines"', expect.stringMatching(/^1,"Lamp Post"," \+4 Copper per Level; /)]);
    await click(tabs()[3]);
    const { damageMin, damageMax } = units.units.find(({ ref }) => ref.name === "Beacon")!.combat!;
    expect((await download()).lines).toEqual([
      '"Era","Name","Class","Tier","Health","Defense","Damage","Movement","Upkeep","Lowest Damage"',
      expect.stringMatching(new RegExp(`^2,"Beacon","[^"]+","Tier II",\\d+,\\d+,${damageMax},\\d+,\\d*,${damageMin}$`)),
    ]);
  });

  it("counts the tiers from the furthest form that the faction begins with", async () => {
    answers["/api/game/units"] = { ...units, units: units.units.map((unit) => ({ ...unit, fromTheStart: unit.fromTheStart || unit.ref.name === "Beacon" })) };
    await openAt(`${plan}&list=units`);
    expect((await download()).lines[1]).toContain('"Beacon"');
    expect((await download()).lines[1]).toContain('"Tier I"');
  });
});
