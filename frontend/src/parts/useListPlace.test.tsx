import { act, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, type InitialEntry } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { DataTable, type Column } from "./DataTable";
import { RowButton } from "./RowButton";
import { forgetSteps } from "./useListPlace";

const columns: Column<string>[] = [{ id: "name", title: "Name", cell: (name) => <RowButton>{name}</RowButton> }];

function List() {
  const { params } = useAddress();
  const rows = ["Wick", "Moss"];
  const groups = rows.map((name) => ({ id: name.toLowerCase(), heading: `All of ${name}`, rows: [name] }));
  const openKey = params.get("open") ?? undefined;
  return <DataTable label="Things" columns={columns} rows={rows} groups={groups} rowKey={(name) => name} openKey={openKey} empty="None" />;
}

/** What has moved the window, and the row that was brought into view. jsdom has no layout, so every place is told here. */
let moves: unknown[];

beforeEach(() => {
  forgetSteps();
  moves = [];
  vi.spyOn(window, "scrollBy").mockImplementation((how) => void moves.push(how));
  Element.prototype.scrollIntoView = function () {
    moves.push(this.textContent);
  };
  return () => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  };
});

/** So far above the upper edge of the window. */
function scrollPast(pixels: number) {
  screen.getByRole("table").parentElement!.getBoundingClientRect = () => new DOMRect(0, -pixels);
}

async function openAt(...entries: InitialEntry[]) {
  const router = createMemoryRouter(
    [
      { path: "/list", element: <List /> },
      { path: "/other", element: "Another page" },
    ],
    { initialEntries: entries, initialIndex: 0 },
  );
  render(<RouterProvider router={router} />);
  const go = (to: string | number, how = {}) => act(() => (typeof to === "number" ? router.navigate(to) : router.navigate(to, how)));
  return { go, change: (to: string) => go(to, { replace: true }) };
}

describe("a list that was scrolled", () => {
  it("starts at its top with another sorting and other filters", async () => {
    const { change } = await openAt("/list");
    scrollPast(300);
    await change("/list?q=dust");
    await change("/list?q=dust&sort=-might");
    expect(moves).toEqual([{ top: -300 }, { top: -300 }]);
  });

  it("starts at the group that the address names, but not after Back", async () => {
    const { go, change } = await openAt("/list");
    screen.getByText("All of Moss").closest("tbody")!.getBoundingClientRect = () => new DOMRect(0, 500);
    await change("/list?q=dust#moss");
    expect(moves).toEqual([{ top: 500 }]);
    await go("/other");
    await go(-1);
    expect(moves).toHaveLength(1);
  });

  it("stays where it is after Back to other filters, and when only something opens or is taken", async () => {
    const { go } = await openAt("/list?q=a");
    await go("/list?q=b");
    scrollPast(300);
    await go("/list?q=b&open=Moss");
    await go("/list?q=b&open=Moss&take=Moss", { replace: true });
    await go(-2);
    expect(moves).toEqual([]);
  });

  it("brings the row of a link into view, but not after Back", async () => {
    const { go } = await openAt("/other");
    vi.stubGlobal("innerHeight", -1);
    await go("/list?open=Moss");
    expect(moves).toEqual(["Moss"]);
    await go("/other");
    await go(-1);
    expect(moves).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it("takes the keyboard from the title to the row of a link, if the rows came after the page", async () => {
    const { go } = await openAt("/other");
    const title = document.body.appendChild(document.createElement("h1"));
    title.tabIndex = -1;
    title.focus();
    await go("/list?open=Moss");
    expect(screen.getByRole("button", { name: "Moss" })).toHaveFocus();
    title.remove();
  });
});
