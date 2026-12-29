import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { DataTable, type Column } from "./DataTable";
import { RowButton } from "./RowButton";
import { rowsOf } from "./rowsOf";
import { WithoutTitle } from "./WithoutTitle";

const ofTheTower = () => (
  <>
    <WithoutTitle>Of the </WithoutTitle>
    <a href="#tower">Tower</a>
  </>
);

/** Each row is 10 high and the details of one are 200. jsdom has no layout, so it is told here. */
function Things() {
  const [open, setOpen] = useState<string>();
  const columns: Column<string>[] = [
    { id: "name", title: "Name", cell: (name) => <RowButton onClick={() => setOpen(name === open ? undefined : name)}>{name}</RowButton> },
    { id: "of", title: "Of", leavesBelow: 900, foldsInto: "name", cell: ofTheTower },
    { id: "light", title: "Light", numeric: true, cell: (name) => name.length },
  ];
  return (
    <MemoryRouter>
      <DataTable
        label="Things"
        columns={columns}
        rows={["Wick", "Moss", "Lantern"]}
        rowKey={(name) => `Thing_${name}`}
        hasKeys
        openKey={open && `Thing_${open}`}
        opened={open && <p>All about {open}</p>}
        empty="None"
      />
    </MemoryRouter>
  );
}

const row = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name}`) });
const press = (element: Element) => userEvent.click(element);

it("shows the details directly under the row that is pressed, one at a time", async () => {
  render(<Things />);
  await press(within(row("Moss")).getByText("4"));
  expect(row("Moss").nextElementSibling).toHaveTextContent("All about Moss");
  expect(screen.getByRole("button", { name: "Moss" })).toHaveAttribute("aria-expanded", "true");
  await press(screen.getByRole("button", { name: "Lantern" }));
  expect(screen.queryByText("All about Moss")).not.toBeInTheDocument();
  expect(row("Lantern").nextElementSibling).toHaveTextContent("All about Lantern");
  // A link in a row leads where it says.
  await press(within(row("Wick")).getByRole("link"));
  expect(row("Lantern").nextElementSibling).toHaveTextContent("All about Lantern");
  await userEvent.keyboard("{Tab}");
  screen.getByRole("button", { name: "Lantern" }).focus();
  await userEvent.keyboard("{Enter}");
  expect(screen.queryByText(/All about/)).not.toBeInTheDocument();
});

it("keeps the row that is pressed in its place when details above it close", async () => {
  render(<Things />);
  const all = screen.getAllByRole("row").slice(1);
  all.forEach((one) => {
    one.getBoundingClientRect = () => {
      const before = [...one.parentElement!.children].slice(0, [...one.parentElement!.children].indexOf(one));
      return new DOMRect(0, before.reduce((sum, { ariaLabel }) => sum + (ariaLabel === "Details" ? 200 : 10), 0));
    };
  });
  const moved = vi.spyOn(window, "scrollBy").mockImplementation(() => undefined);
  // A browser scrolls by itself when something above closes, but not always by enough, and there is no event for it yet.
  let position = 500;
  const scrolled = vi.spyOn(window, "scrollY", "get").mockImplementation(() => position--);
  await press(screen.getByRole("button", { name: "Wick" }));
  await press(screen.getByRole("button", { name: "Lantern" }));
  expect(moved.mock.calls.map(([how]) => (how as ScrollToOptions).top)).toEqual([0, -200]);
  scrolled.mockRestore();
  moved.mockRestore();
});

it("says a column that has no room under the words of another one, with those of its title, and copies it from there", () => {
  const { unmount } = render(<Things />);
  expect(rowsOf("Things").slice(0, 2)).toEqual([["Key", "Name", "Of", "Light"], ["Thing_Wick", "Wick", "Tower", 4]]);
  unmount();
  localStorage.setItem("showKeys", "true");
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  const room = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(700);
  render(<Things />);
  expect(screen.getAllByRole("columnheader").map(({ textContent }) => textContent)).toEqual(["Name", "Light"]);
  const name = within(row("Wick")).getByRole("rowheader");
  expect(within(name).getByRole("link", { name: "Tower" })).toBeInTheDocument();
  expect(within(name).getByRole("button", { name: "Thing_Wick" })).toBeInTheDocument();
  expect(rowsOf("Things").slice(0, 2)).toEqual([["Key", "Name", "Light"], ["Thing_Wick", "Wick; Of the Tower", 4]]);
  room.mockRestore();
  vi.unstubAllGlobals();
  localStorage.clear();
});
