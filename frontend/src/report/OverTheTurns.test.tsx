import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { inventedReport } from "./inventedReport";
import { choose, onAPhone, openPage, rowsOf, startServer, theFile } from "./openReport";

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

async function open(file = theFile()) {
  const router = openPage();
  await choose(file);
  await screen.findByRole("table", { name: "The empires" });
  return router;
}

const slider = () => screen.getByRole<HTMLInputElement>("slider", { name: "Turn" });
const goToTurn = (turn: number) => fireEvent.change(slider(), { target: { value: turn } });
const show = (name: string) => userEvent.selectOptions(screen.getByLabelText("Lines of"), name);
/** "Reed Folk 2 5,000", from the top. */
const atTheLines = () => screen.getAllByRole("checkbox", { checked: true }).map((name) => name.textContent);
/** What is said aloud on a turn, the highest first. */
const said = () => slider().getAttribute("aria-valuetext")!.split(". ")[1].split(/, (?=[A-Z])/);
/** The names in the table with one of its numbers. */
const inTable = (column: string) => {
  const table = screen.getByRole("table", { name: "The empires" });
  const at = within(table).getAllByRole("columnheader").findIndex((title) => title.textContent === column);
  return rowsOf(table).map((cells) => `${cells[0]}: ${cells[at]}`);
};
const chart = () => screen.getByRole("img", { name: /The slider goes through the turns/ });
const lines = () => [...chart().querySelectorAll<SVGPathElement>("[data-drawn]")];
const line = (id: number | string) => chart().querySelector<SVGPathElement>(`[data-drawn="${id}"]`)!;
/** How far from the left each point of each of its parts is. */
const partsOf = (path: Element) =>
  path
    .getAttribute("d")!
    .split("M")
    .slice(1)
    .map((part) => [...new Set(part.split("L").map((place) => Number(place.split(" ")[0])))]);

describe("a game turn by turn", () => {
  beforeEach(startServer);

  it("goes from turn 1 to the last one, and the table and the names at the lines have the numbers of that turn", async () => {
    await open();
    expect(said()).toEqual(["Reed Folk 2 5,000", "Lantern Guild (you) 1,500", "Lantern Guild 500", "Reed Folk 1 100"]);
    expect(atTheLines()).toEqual(["Reed Folk 2 5,000", "Lantern Guild (you) 1,500", "Lantern Guild 500", "Reed Folk 1 100"]);
    // Turn 0 is before the game.
    expect([slider().min, slider().max, slider().value]).toEqual(["1", "5", "5"]);

    goToTurn(4);
    expect(screen.getByRole("columnheader", { name: "Empire on turn 4" })).toBeInTheDocument();
    expect(said()).toEqual(["Reed Folk 2 4,000", "Lantern Guild (you) 1,200", "Lantern Guild 400", "Reed Folk 1 80"]);
    expect(atTheLines()).toEqual(["Reed Folk 2 4,000", "Lantern Guild (you) 1,200", "Lantern Guild 400", "Reed Folk 1 80"]);
    expect(inTable("Score")).toEqual(["Reed Folk 2: 4,000", "Lantern Guild (you): 1,200", "Lantern Guild: 400", "Reed Folk 1 no City since turn 4: 80"]);
    // The Eras of that turn, too. On the next one the Lantern Guild came into its third.
    expect(inTable("Era")).toEqual(["Reed Folk 2: 3", "Lantern Guild (you): 2", "Lantern Guild: 2", "Reed Folk 1 no City since turn 4: 1"]);
    goToTurn(3);
    expect(inTable("Cities").at(-1)).toBe("Reed Folk 1: 1");
  });

  it("shows what the table is sorted by, and who has led in it since when", async () => {
    await open(fileWhere(({ turn }, empire) => ({ food: empire === 0 ? turn * 10 : 25 - empire })));
    expect(screen.getByText("Reed Folk 2 led on every turn.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Food" }));
    expect(screen.getByRole("img", { name: /^Food, turn 1 to 5/ })).toBeInTheDocument();
    expect(screen.getByText("Lantern Guild (you) has led since turn 3, Reed Folk 1 before that.")).toBeInTheDocument();
    await show("Cities");
    expect(screen.getByRole("columnheader", { name: "Cities" })).toHaveAttribute("aria-sort", "descending");
    // The two that have no lines keep those of the score.
    await userEvent.click(screen.getByRole("button", { name: "Era" }));
    expect(screen.getByRole("img", { name: /^Score, turn 1 to 5/ })).toBeInTheDocument();
  });

  it("is still found where it was a part of its own", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    openPage("/summary?view=over-time");
    await choose(theFile());
    await screen.findByRole("table", { name: "The empires" });
    expect(within(scroll.mock.contexts[0] as HTMLElement).getByRole("slider", { name: "Turn" })).toBeInTheDocument();
  });

  it("leads the mouse to the same values", async () => {
    await open();
    const [first, , third, , last] = partsOf(line(0))[0];
    for (const [place, turn] of [[third + 2, 3], [first - 40, 1], [last + 90, 5], [first, 1]]) {
      fireEvent.pointerMove(chart(), { clientX: place });
      expect(slider()).toHaveValue(`${turn}`);
    }
  });

  it("leads a finger there when it taps or goes sideways, not when it scrolls the page", async () => {
    await open();
    const [, second, third, fourth] = partsOf(line(0))[0];
    fireEvent.click(chart(), { clientX: third });
    expect(slider()).toHaveValue("3");
    fireEvent.pointerDown(chart(), { pointerType: "touch", clientX: second, clientY: 200 });
    fireEvent.pointerMove(chart(), { pointerType: "touch", clientX: second + 4, clientY: 180 });
    expect(slider()).toHaveValue("3");
    fireEvent.pointerMove(chart(), { pointerType: "touch", clientX: fourth, clientY: 190 });
    expect(slider()).toHaveValue("4");
  });

  it("tells two empires of one faction apart", async () => {
    await open();
    const [mine, reed, otherReed, lantern] = [0, 1, 2, 3].map(line);
    expect(mine.style.stroke).toBe(lantern.style.stroke);
    expect([mine, reed, otherReed, lantern].map((path) => path.getAttribute("stroke-dasharray"))).toEqual([null, expect.anything(), expect.anything(), expect.anything()]);
    expect(new Set([mine, reed, otherReed, lantern].map((path) => path.style.stroke + path.getAttribute("stroke-dasharray")!)).size).toBe(4);
    expect(Number(mine.getAttribute("stroke-width"))).toBeGreaterThan(Number(lantern.getAttribute("stroke-width")));
  });

  it("ends the Approval of who has no City, and does not say 100", async () => {
    await open(fileWhere(({ cities }) => (cities === 0 ? { approval: 100 } : {})));
    await show("Approval");
    expect(said()).toEqual(["Lantern Guild (you) 50", "Reed Folk 2 50", "Lantern Guild 50", "Reed Folk 1 no City"]);
    expect(inTable("Approval").at(-1)).toBe("Reed Folk 1 no City since turn 4: no City");
    const [[from, to], ...more] = partsOf(line(1));
    const everyTurn = partsOf(line(0))[0];
    expect([from, to, more]).toEqual([everyTurn[1], everyTurn[2], []]);
  });

  it("tells what is not known from 0, and goes below 0", async () => {
    await open(fileWhere(({ turn }, empire) => (turn !== 5 ? {} : empire === 1 ? { dust: "?" } : { dust: [0, 0, -728.4, -0.3][empire] })));
    await show("Dust");
    expect(said()).toEqual(["Lantern Guild (you) 0", "Lantern Guild 0", "Reed Folk 2 −728", "Reed Folk 1 not known"]);
    expect(inTable("Dust")).toEqual(["Lantern Guild (you): 0", "Lantern Guild: 0", "Reed Folk 2: −728", "Reed Folk 1 no City since turn 4: Not known"]);
    // The lowest value stands on the lower edge, not under it.
    const heights = lines().flatMap((path) => [...path.getAttribute("d")!.matchAll(/ (-?[\d.]+)/g)].map(([, height]) => Number(height)));
    expect(Math.max(...heights)).toBe(420 - 26);
  });

  it("says which numbers the report does not have", async () => {
    await open(fileWhere(() => ({ influence: 0 })));
    await show("Influence");
    expect(screen.getByText("The report has no numbers for Influence.")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reed Folk 2" }));
    expect(screen.getAllByText("The report has no numbers for Influence.")).toHaveLength(2);
    expect(said()).toEqual(["Science 6", "Dust 5", "Industry 4", "Food 3", "Influence not known"]);
  });

  it("has the economy of any empire in its opened row, and what else the report says of it", async () => {
    await open(fileWhere((_, empire) => ({ food: 10 * empire })));
    await userEvent.click(screen.getByRole("button", { name: "Reed Folk 2" }));
    const row = within(screen.getByRole("region", { name: "Empire details" }));
    expect(row.getAllByRole("checkbox").map((name) => name.textContent)).toEqual(["Food 20", "Science 6", "Dust 5", "Industry 4", "Influence 2"]);
    expect(new Set([...row.getByRole("img").querySelectorAll<SVGPathElement>("[data-drawn]")].map((path) => path.style.stroke)).size).toBe(5);
    expect(row.getAllByRole("definition").map((fact) => fact.textContent)).toEqual(["on 5 of 5 turns", "Reed Folk", "2 technologies", "1 City", "I played this one"]);
    // Both sliders are the same turn.
    fireEvent.change(row.getByRole("slider"), { target: { value: 2 } });
    expect(screen.getByRole("columnheader", { name: "Empire on turn 2" })).toBeInTheDocument();
    await userEvent.click(row.getByRole("link", { name: "2 technologies" }));
    expect(await screen.findByRole("heading", { name: "2 technologies of Reed Folk 2" })).toBeInTheDocument();
  });

  it("lets the reader take lines away and bring them back, and keeps that out of the address", async () => {
    const router = await open();
    await userEvent.click(screen.getByRole("checkbox", { name: /^Reed Folk 2/ }));
    expect(lines().map((path) => path.dataset.drawn)).toEqual(["1", "3", "0"]);
    expect(said().join()).not.toContain("Reed Folk 2");
    // The keyboard goes with the name, and its value is still there to hear.
    expect(screen.getByRole("checkbox", { name: "Reed Folk 2 5,000", checked: false })).toHaveFocus();
    // The same empires are compared in another number.
    await show("Food");
    expect(lines()).toHaveLength(3);
    await userEvent.click(screen.getByRole("button", { name: "Take all away" }));
    expect(lines()).toEqual([]);
    await userEvent.click(screen.getByRole("checkbox", { name: /^Lantern Guild \(you\)/ }));
    expect(lines().map((path) => path.dataset.drawn)).toEqual(["0"]);
    await userEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(lines()).toHaveLength(4);
    expect(router.state.location.search).toBe("?sort=-food");
  });

  it("lifts the line of an empire that somebody points at in the table", async () => {
    await open();
    const faded = () => lines().filter((path) => path.getAttribute("opacity") !== "1").map((path) => path.dataset.drawn);
    await userEvent.hover(screen.getByRole("button", { name: "Reed Folk 2" }));
    expect(faded()).toEqual(["1", "3", "0"]);
    await userEvent.unhover(screen.getByRole("button", { name: "Reed Folk 2" }));
    await userEvent.hover(chart());
    expect(faded()).toEqual([]);
  });

  it("has all of it as a table, too", async () => {
    await open();
    await show("Technologies");
    await userEvent.click(screen.getByRole("button", { name: /as a table$/ }));
    const table = screen.getByRole("table", { name: "Technologies by turn" });
    expect(within(table).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Turn", "Lantern Guild (you)", "Reed Folk 1", "Reed Folk 2", "Lantern Guild"]);
    expect(rowsOf(table)).toEqual([1, 2, 3, 4, 5].map((turn) => [turn, ...Array(4).fill(turn + 1)].map(String)));
  });

  it("has a line for each empire on a phone", async () => {
    onAPhone();
    await open();
    await userEvent.click(screen.getByRole("button", { name: /as a table$/ }));
    const [first] = within(screen.getByRole("table", { name: "Score by turn" })).getAllByRole("row").slice(1);
    expect(first.firstElementChild).toHaveTextContent("Turn 1");
    expect([...first.lastElementChild!.children].map(({ textContent }) => textContent)).toEqual(["Lantern Guild (you): 300", "Reed Folk 1: 20", "Reed Folk 2: 1,000", "Lantern Guild: 100"]);
  });

  it("begins at the last turn of the next file", async () => {
    await open();
    goToTurn(2);
    await userEvent.click(screen.getByRole("button", { name: "Load another file" }));
    await choose(theFile({ allStats: { ...allStats, maxTurn: 3, empires: allStats.empires.map((empire) => ({ ...empire, perTurn: empire.perTurn.slice(0, 4) })) } }));
    await screen.findByText(/3 turns/);
    expect([slider().max, slider().value]).toEqual(["3", "3"]);
  });
});
