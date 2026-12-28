import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { inventedReport } from "./inventedReport";
import { choose, goTo, onAPhone, openPage, rowsOf, startServer, theFile } from "./openReport";

const { allStats } = inventedReport;
type InventedTurn = (typeof allStats.empires)[number]["perTurn"][number];

/** The file with other numbers. */
const fileWhere = (change: (turn: InventedTurn, empire: number) => object) =>
  theFile({
    allStats: {
      ...allStats,
      empires: allStats.empires.map((empire) => ({ ...empire, perTurn: empire.perTurn.map((turn) => ({ ...turn, ...change(turn, empire.empireIndex) })) })),
    },
  });

async function openTab(file = theFile()) {
  const router = openPage();
  await choose(file);
  await screen.findByRole("navigation", { name: "Parts of the report" });
  await goTo("Over time");
  return router;
}

const slider = () => screen.getByRole<HTMLInputElement>("slider", { name: "Turn" });
const goToTurn = (turn: number) => fireEvent.change(slider(), { target: { value: turn } });
const show = (name: string) => userEvent.selectOptions(screen.getByLabelText("Show"), name);
/** "Reed Folk 2 5,000", from the highest. What is read aloud is what stands there. */
const list = () =>
  screen.getAllByRole("checkbox").map((box) => {
    const aloud = box.getAttribute("aria-label")!;
    expect(box.closest("label")!.textContent.toLowerCase()).toBe(aloud.replace(/ (?=([-\d,]+|no City|not known)$)/, "").toLowerCase());
    return aloud;
  });
const chart = () => screen.getByRole("img", { name: /The slider goes through the turns/ });
const lines = () => [...chart().querySelectorAll<SVGPathElement>("[data-line]")];
const line = (id: number | string) => chart().querySelector(`[data-line="${id}"]`)!;
/** How far from the left each point of each of its parts is. */
const partsOf = (path: Element) =>
  path
    .getAttribute("d")!
    .split("M")
    .slice(1)
    .map((part) => [...new Set(part.split("L").map((place) => Number(place.split(" ")[0])))]);

describe("a game turn by turn", () => {
  beforeEach(startServer);

  it("goes from turn 1 to the last one, and has every value of a turn, the highest first", async () => {
    await openTab();
    expect(screen.getByRole("heading", { name: "Score on turn 5" })).toBeInTheDocument();
    expect(list()).toEqual(["Reed Folk 2 5,000", "Lantern Guild (you) 1,500", "Lantern Guild 500", "Reed Folk 1 100"]);
    // Turn 0 is before the game.
    expect([slider().min, slider().max, slider().value]).toEqual(["1", "5", "5"]);

    goToTurn(1);
    expect(screen.getByRole("heading", { name: "Score on turn 1" })).toBeInTheDocument();
    expect(list()).toEqual(["Reed Folk 2 1,000", "Lantern Guild (you) 300", "Lantern Guild 100", "Reed Folk 1 20"]);
    expect(slider()).toHaveAttribute("aria-valuetext", "Turn 1. Reed Folk 2 1,000, Lantern Guild (you) 300, Lantern Guild 100, Reed Folk 1 20");
  });

  it("leads the mouse to the same values", async () => {
    await openTab();
    const [first, , third, , last] = partsOf(line(0))[0];
    for (const [place, turn] of [[third + 2, 3], [first - 40, 1], [last + 90, 5], [first, 1]]) {
      fireEvent.pointerMove(chart(), { clientX: place });
      expect(slider()).toHaveValue(`${turn}`);
    }
  });

  it("leads a finger there when it taps or goes sideways, not when it scrolls the page", async () => {
    await openTab();
    const [, second, third, fourth] = partsOf(line(0))[0];
    fireEvent.click(chart(), { clientX: third });
    expect(slider()).toHaveValue("3");
    fireEvent.pointerDown(chart(), { pointerType: "touch", clientX: second, clientY: 200 });
    fireEvent.pointerMove(chart(), { pointerType: "touch", clientX: second + 4, clientY: 180 });
    expect(slider()).toHaveValue("3");
    fireEvent.pointerMove(chart(), { pointerType: "touch", clientX: fourth, clientY: 190 });
    expect(slider()).toHaveValue("4");
  });

  it("tells two empires of one faction apart, and has the name of each at its line", async () => {
    await openTab();
    const [mine, reed, otherReed, lantern] = [0, 1, 2, 3].map(line);
    expect(mine.getAttribute("stroke")).toBe(lantern.getAttribute("stroke"));
    expect([mine, reed, otherReed, lantern].map((path) => path.getAttribute("stroke-dasharray"))).toEqual([null, expect.anything(), expect.anything(), expect.anything()]);
    expect(new Set([mine, reed, otherReed, lantern].map((path) => path.getAttribute("stroke") + path.getAttribute("stroke-dasharray")!)).size).toBe(4);
    expect(Number(mine.getAttribute("stroke-width"))).toBeGreaterThan(Number(lantern.getAttribute("stroke-width")));
    for (const name of ["Lantern Guild (you)", "Reed Folk 1", "Reed Folk 2", "Lantern Guild"]) expect(within(chart()).getByText(name)).toBeInTheDocument();
  });

  it("ends the Approval of who has no City, and does not say 100", async () => {
    await openTab(fileWhere(({ cities }) => (cities === 0 ? { approval: 100 } : {})));
    await show("Approval");
    expect(list()).toEqual(["Lantern Guild (you) 50", "Reed Folk 2 50", "Lantern Guild 50", "Reed Folk 1 no City"]);
    const [[from, to], ...more] = partsOf(line(1));
    const everyTurn = partsOf(line(0))[0];
    expect([from, to, more]).toEqual([everyTurn[1], everyTurn[2], []]);
  });

  it("tells what is not known from 0, and goes below 0", async () => {
    await openTab(fileWhere(({ turn }, empire) => (turn !== 5 ? {} : empire === 1 ? { dust: "?" } : { dust: [0, 0, -728.4, -0.3][empire] })));
    await show("Dust");
    expect(list()).toEqual(["Lantern Guild (you) 0", "Lantern Guild 0", "Reed Folk 2 -728", "Reed Folk 1 not known"]);
    expect(slider().getAttribute("aria-valuetext")).toContain("Reed Folk 1 not known");
    // The lowest value stands on the lower edge, not under it.
    const heights = lines().flatMap((path) => [...path.getAttribute("d")!.matchAll(/ (-?[\d.]+)/g)].map(([, height]) => Number(height)));
    expect(Math.max(...heights)).toBe(420 - 26);
  });

  it("says which numbers the report does not have", async () => {
    await openTab(fileWhere(() => ({ influence: 0 })));
    await show("Influence");
    expect(screen.getByText("The report has no numbers for Influence.")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    await show("Economy: Reed Folk 2");
    expect(screen.getByText("The report has no numbers for Influence.")).toBeInTheDocument();
    expect(list()).toEqual(["Science 6", "Dust 5", "Industry 4", "Food 3", "Influence not known"]);
  });

  it("has the economy of any empire", async () => {
    await openTab(fileWhere((_, empire) => ({ food: 10 * empire })));
    await show("Economy: Reed Folk 1");
    expect(screen.getByRole("heading", { name: "Economy of Reed Folk 1 on turn 5" })).toBeInTheDocument();
    expect(list()).toEqual(["Food 10", "Science 6", "Dust 5", "Industry 4", "Influence 2"]);
    expect(new Set(lines().map((path) => path.getAttribute("stroke"))).size).toBe(5);
  });

  it("shows the ones that are ticked, and keeps that out of the address", async () => {
    const router = await openTab();
    await userEvent.click(screen.getByRole("checkbox", { name: /^Reed Folk 2/ }));
    expect(lines().map((path) => path.dataset.line)).toEqual(["1", "3", "0"]);
    // Its value is still there to read.
    expect(list()).toContain("Reed Folk 2 5,000");
    expect(slider().getAttribute("aria-valuetext")).not.toContain("Reed Folk 2");
    await userEvent.click(screen.getByRole("button", { name: "None" }));
    expect(lines()).toEqual([]);
    await userEvent.click(screen.getByRole("checkbox", { name: /^Lantern Guild \(you\)/ }));
    expect(lines().map((path) => path.dataset.line)).toEqual(["0"]);
    await userEvent.click(screen.getByRole("button", { name: "All" }));
    expect(lines()).toHaveLength(4);
    await show("Food");
    expect(router.state.location.search).toBe("?view=over-time");
  });

  it("has all of it as a table, too", async () => {
    await openTab();
    await show("Technologies");
    await userEvent.click(screen.getByText("As a table"));
    const table = screen.getByRole("table", { name: "Technologies by turn" });
    expect(within(table).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Turn", "Lantern Guild (you)", "Reed Folk 1", "Reed Folk 2", "Lantern Guild"]);
    expect(rowsOf(table)).toEqual([1, 2, 3, 4, 5].map((turn) => [turn, ...Array(4).fill(turn + 1)].map(String)));
  });

  it("keeps each name with its number on a phone", async () => {
    onAPhone();
    await openTab();
    await userEvent.click(screen.getByText("As a table"));
    const [cells] = rowsOf(screen.getByRole("table", { name: "Score by turn" }));
    expect(cells[0]).toBe("Turn 1");
    // Only the space after a dot can break.
    expect(cells.at(-1)!.split(" ")).toEqual(["Lantern Guild (you): 300 ·", "Reed Folk 1: 20 ·", "Reed Folk 2: 1,000 ·", "Lantern Guild: 100"].map((part) => part.replaceAll(" ", "\u00a0")));
  });

  it("begins at the last turn of the next file", async () => {
    await openTab();
    goToTurn(2);
    await userEvent.click(screen.getByRole("button", { name: "Load another file" }));
    await choose(theFile({ allStats: { ...allStats, maxTurn: 3, empires: allStats.empires.map((empire) => ({ ...empire, perTurn: empire.perTurn.slice(0, 4) })) } }));
    await screen.findByText(/3 turns/);
    if (!screen.queryByRole("slider")) await goTo("Over time");
    expect([slider().max, slider().value]).toEqual(["3", "3"]);
  });
});
