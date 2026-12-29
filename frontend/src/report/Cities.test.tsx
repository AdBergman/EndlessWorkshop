import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { inventedReport } from "./inventedReport";
import { choose, onAPhone, openPage, rowsOf, server, startServer, theFile, whose } from "./openReport";

const [oddhaven, wrenmoor] = inventedReport.cityBreakdown.cities;

beforeEach(startServer);

afterEach(() => vi.unstubAllGlobals());

const table = () => screen.findByRole("table", { name: "Cities at the end" });
const names = async () => rowsOf(await table()).map(([name]) => name);

async function open(cities: object[] = [oddhaven, wrenmoor]) {
  openPage("/summary?view=cities");
  await choose(theFile({ cityBreakdown: { cities } }));
  await table();
}

/** What an opened row says: "Food": "10 of 100". */
async function openedRow(name: string) {
  await userEvent.click(screen.getByRole("button", { name }));
  const row = screen.getByRole("region", { name: "City details" });
  const facts = within(row).getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling!.textContent]);
  return { row, facts: Object.fromEntries(facts) };
}

describe("the Cities at the end of a game", () => {
  it("have the numbers of the report, the most Industry first, and every title sorts both ways", async () => {
    await open([oddhaven, { ...wrenmoor, isCapital: false, isBesieged: true, isMutinous: true, productionNet: 1234.5, population: 9 }]);
    expect(rowsOf(await table())).toEqual([
      ["Wrenmoor Besieged, Mutinous", "Reed Folk 2", "9 of 12", "+1 in 2 turns", "1,235", "Humming 50%", "5", "2", "100"],
      ["Oddhaven Capital", "Lantern Guild (you)", "7 of 12", "+1 in 2 turns", "45", "Humming 50%", "5", "2", "100"],
    ]);
    const titles = within(await table()).getAllByRole("columnheader");
    for (const title of titles) {
      const button = within(title).getByRole("button");
      await userEvent.click(button);
      const first = title.getAttribute("aria-sort");
      await userEvent.click(button);
      expect([first, title.getAttribute("aria-sort")].sort()).toEqual(["ascending", "descending"]);
    }
  });

  it("are shown for one empire, or by empire", async () => {
    await open([oddhaven, wrenmoor, { ...oddhaven, name: "Third", productionNet: 1 }]);
    await userEvent.click(screen.getByRole("button", { name: "By empire" }));
    expect(await names()).toEqual(["Lantern Guild (you) 2", "Oddhaven Capital", "Third Capital", "Reed Folk 2 1", "Wrenmoor Capital"]);
    await userEvent.click(screen.getByRole("button", { name: "Remove the filter By empire" }));
    await whose("Reed Folk 2");
    expect(await names()).toEqual(["Wrenmoor Capital"]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("1 City");
  });

  it("say when each grows, the next one first, and last who never does", async () => {
    const growing = (name: string, turnBeforeGrowth: unknown) => ({ ...oddhaven, name, isCapital: false, turnBeforeGrowth });
    await open([growing("Never", 2147483.75), growing("Who knows", -1), growing("Slow", 11.2), growing("Soon", 1)]);
    await userEvent.click(screen.getByRole("button", { name: "Growth" }));
    expect(rowsOf(await table()).map(([name, , , growth]) => [name, growth])).toEqual([
      ["Soon", "+1 in 1 turn"],
      ["Slow", "+1 in 12 turns"],
      ["Never", "Does not grow"],
      ["Who knows", "Not known"],
    ]);
  });

  it("are not sorted by what a phone does not show", async () => {
    onAPhone();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    const options = within(screen.getByLabelText("Sorted by")).getAllByRole("option").map(({ textContent }) => textContent);
    expect(options).toEqual(["City", "Empire", "Population", "Industry", "Approval", "Districts", "Territories", "Fortification"].map((title) => `By ${title}`));
    expect(within(await table()).queryByText(/in 2 turns/)).not.toBeInTheDocument();
  });

  it("say what is not known, and never 0 for it", async () => {
    await open([{ empireIndex: 0, name: "Barehill" }]);
    expect(rowsOf(await table())).toEqual([["Barehill", "Lantern Guild (you)", ...Array(7).fill("Not known")]]);
    const { row, facts } = await openedRow("Barehill");
    expect(facts).toEqual(Object.fromEntries(["Population", "Food", "Food gain", "Production", "Fortified", "Militia", "Distance to Capital"].map((fact) => [fact, "Not known"])));
    expect(row).not.toHaveTextContent("0");
  });
});

describe("the opened row of a City", () => {
  it("says who comes when, and how full the store is", async () => {
    await open([oddhaven, { ...wrenmoor, turnBeforeGrowth: 1, foodGainInPercent: 0.097, isCapital: false, distanceWithCapital: 6 }]);
    const { facts } = await openedRow("Oddhaven");
    // 0.56 is 56%, and not the next higher number.
    expect(facts).toMatchObject({ Population: "+1 Glimmerkin in 2 turns", Food: "10 of 100", "Food gain": "56%", Industry: "44.5" });
    expect(facts).not.toHaveProperty("Distance to Capital");
    const other = await openedRow("Wrenmoor");
    expect(other.facts).toMatchObject({ Population: "+1 Glimmerkin in 1 turn", "Food gain": "9.7%", "Distance to Capital": "6" });
  });

  it("says that a City does not grow where the file has two million turns", async () => {
    await open([{ ...oddhaven, turnBeforeGrowth: 2147483.75, foodGainInPercent: 0 }]);
    const { facts } = await openedRow("Oddhaven");
    expect(facts).toMatchObject({ Population: "Does not grow", "Food gain": "0%" });
  });

  it.each([
    ["the older mod counts it", {}, "0"],
    ["the newer mod could not read it", { territoryDefense: [], mainTerritoryFortificationLevel: 4 }, "Not known"],
    ["the newer mod could", { territoryDefense: [{ militia: 3 }], numberOfPresentMilitiaUnits: 3 }, "3"],
  ])("tells no militia from militia that is not known: %s", async (_, fields, militia) => {
    await open([{ ...oddhaven, ...fields }]);
    const { facts } = await openedRow("Oddhaven");
    expect(facts).toMatchObject({ Militia: militia, Fortified: "mainTerritoryFortificationLevel" in fields ? "level 4" : "Not known" });
  });

  it("leads to what the City builds where we have it, and asks for all buildings only then", async () => {
    const post = { currentConstructibleDisplayName: "Lamp Post" };
    await open([oddhaven, { ...oddhaven, ...post, name: "Postham" }, { ...wrenmoor, ...post }]);
    const asked = () => server.sent.filter((request) => request.includes("/cities"));
    expect(asked()).toEqual([]);
    expect((await openedRow("Oddhaven")).facts.Production).toBe("Quillworks");
    expect(asked()).toEqual(['/api/game/cities ""']);
    const ofLantern = await openedRow("Postham");
    expect(within(ofLantern.row).getByRole("link", { name: "Lamp Post" })).toHaveAttribute("href", expect.stringContaining("District_Post"));
    // The Reed Folk cannot have ours.
    const ofReed = await openedRow("Wrenmoor");
    expect(within(ofReed.row).queryByRole("link")).not.toBeInTheDocument();
    expect(ofReed.facts.Production).toBe("Lamp Post");
  });
});
