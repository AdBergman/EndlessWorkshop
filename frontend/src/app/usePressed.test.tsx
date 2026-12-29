import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { DataTable } from "@/parts/DataTable";
import { Hint } from "@/parts/Hint";
import { Opened } from "@/parts/Opened";
import { RowName } from "@/parts/RowName";
import { useOpened } from "@/parts/useOpened";
import { Shell } from "./Shell";
import { reachedByKeyboard } from "./usePressed";

const things = ["Heron", "Moth", "Owl"].map((name) => ({ ref: { kind: "unit" as const, key: name, name }, health: 40 }));

function List() {
  const opened = useOpened(things);
  return (
    <main>
      <h1>List</h1>
      <DataTable
        label="Things"
        columns={[
          { id: "name", title: "Name", cell: ({ ref }) => <Hint content={`More about ${ref.name}`}>{<RowName name={ref.name} onOpen={() => opened.open(ref.key)} />}</Hint> },
          { id: "health", title: "Health", cell: ({ health }) => health },
        ]}
        rows={things}
        rowKey={({ ref }) => ref.key}
        openKey={opened.shown?.ref.key}
        opened={
          <Opened kind="Thing" opened={opened}>
            <Link to="?open=Owl">See the Owl</Link>
          </Opened>
        }
        empty=""
      />
    </main>
  );
}

const nameOf = (name: string) => screen.getByRole("button", { name });
const press = (name: string, role = "button") => userEvent.click(screen.getByRole(role, { name }));
const hasRing = () => !!document.activeElement?.matches(reachedByKeyboard);

beforeEach(() => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="*" element={<List />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
});

afterEach(() => vi.unstubAllGlobals());

it("draws no ring around what a press with the mouse leads to, and the next key goes on from there", async () => {
  await userEvent.click(within(screen.getByRole("row", { name: /^Moth/ })).getByRole("cell", { name: "40" }));
  expect(nameOf("Moth")).toHaveFocus();
  expect(hasRing()).toBe(false);
  expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

  await press("See the Owl", "link");
  expect(nameOf("Owl")).toHaveFocus();
  expect(hasRing()).toBe(false);

  await press("Close details");
  expect(nameOf("Owl")).toHaveFocus();
  expect(hasRing()).toBe(false);

  await userEvent.tab({ shift: true });
  expect(nameOf("Moth")).toHaveFocus();
  expect(hasRing()).toBe(true);
});

it("draws it for the keyboard, also where a script has moved the focus", async () => {
  nameOf("Heron").focus();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(nameOf("Moth")).toHaveFocus();
  expect(hasRing()).toBe(true);

  await userEvent.tab();
  await userEvent.keyboard("{Escape}");
  expect(nameOf("Moth")).toHaveFocus();
  expect(hasRing()).toBe(true);
});
