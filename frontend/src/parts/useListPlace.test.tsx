import { act, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, type InitialEntry } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { DataTable, type Column } from "./DataTable";
import { keptBefore } from "./forReload";
import { forgetPlaces } from "./useListPlace";

beforeEach(forgetPlaces);

const columns: Column<string>[] = [{ id: "name", title: "Name", cell: (name) => <button data-opens>{name}</button> }];

function List() {
  const { params } = useAddress();
  const rows = params.get("q") === "nothing" ? [] : ["Wick", "Moss"];
  const groups = rows.map((name) => ({ id: name.toLowerCase(), heading: `All of ${name}`, rows: [name] }));
  return (
    <DataTable
      label="Things"
      columns={columns}
      rows={rows}
      groups={groups}
      rowKey={(name) => name}
      openKey={params.get("open") ?? undefined}
      empty="None"
    />
  );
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

const box = () => screen.getByRole("table").parentElement!;
/** jsdom has no layout: it takes every number, and says nothing by itself. */
function scrollTo(top: number) {
  box().scrollTop = top;
  box().dispatchEvent(new Event("scroll"));
}

describe("a list that was scrolled", () => {
  it("is where the reader left it after Back, for every step", async () => {
    const { go } = await openAt("/list");
    scrollTo(300);
    await go("/other");
    await go("/list");
    expect(box().scrollTop).toBe(0);
    scrollTo(700);
    await go("/list?open=Moss");
    await go("/other");
    await go(-1);
    // Nobody has scrolled at this step.
    expect(box().scrollTop).toBe(700);
    await go(-2);
    await go(-1);
    expect(box().scrollTop).toBe(300);
  });

  it("is where the reader left it after loading the window again", async () => {
    const { go } = await openAt("/list");
    await go("/list?q=b");
    scrollTo(300);
    window.dispatchEvent(new Event("pagehide"));
    const kept = () => new Map(keptBefore<[string, { top: number }][]>("lists")).values().toArray();
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: "navigate" } as unknown as PerformanceEntry]);
    expect(kept()).toEqual([]);
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: "reload" } as unknown as PerformanceEntry]);
    expect(kept()).toContainEqual({ top: 300, left: 0 });
    vi.restoreAllMocks();
  });

  it("is where the reader left it after Back to other filters", async () => {
    const { go } = await openAt("/list?q=a");
    scrollTo(300);
    await go("/list?q=b");
    scrollTo(500);
    await go(-1);
    expect(box().scrollTop).toBe(300);
    await go(1);
    expect(box().scrollTop).toBe(500);
  });

  it("starts at its top with another sorting and other filters", async () => {
    const { change } = await openAt("/list");
    scrollTo(300);
    await change("/list?q=dust");
    expect(box().scrollTop).toBe(0);
    scrollTo(300);
    await change("/list?q=dust&sort=-might");
    expect(box().scrollTop).toBe(0);
  });

  it("starts at the group that the address names, but not after Back", async () => {
    const moves = vi.spyOn(window, "scrollBy").mockReturnValue(undefined);
    onTestFinished(() => moves.mockRestore());
    const { go, change } = await openAt("/list");
    screen.getByText("All of Moss").closest("tbody")!.getBoundingClientRect = () => new DOMRect(0, 500);
    await change("/list?q=dust#moss");
    expect(moves.mock.calls).toEqual([[{ top: 500 }]]);
    scrollTo(600);
    await go("/other");
    await go(-1);
    expect(moves).toHaveBeenCalledTimes(1);
    expect(box().scrollTop).toBe(600);
  });

  it("starts at its top for an address that somebody types over another", async () => {
    const { go } = await openAt("/list?q=a", { pathname: "/list", search: "?q=b", key: "default" });
    scrollTo(300);
    await go(1);
    expect(box().scrollTop).toBe(0);
  });

  it("stays when only something opens beside it", async () => {
    const { go } = await openAt("/list?q=dust");
    scrollTo(300);
    await go("/list?q=dust&open=Moss");
    expect(box().scrollTop).toBe(300);
    await go("/list?q=dust&open=Wick&compare=Wick,Moss&at=2");
    expect(box().scrollTop).toBe(300);
    await go(-2);
    expect(box().scrollTop).toBe(300);
  });

  it("brings the row of a link into view, but not after Back", async () => {
    const scrolled: (string | null)[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.textContent);
    };
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "scrollIntoView"));
    const { go } = await openAt("/other");
    await go("/list?open=Moss");
    expect(scrolled).toEqual(["Moss"]);
    scrollTo(900);
    await go("/other");
    await go(-1);
    expect(scrolled).toHaveLength(1);
    expect(box().scrollTop).toBe(900);
  });
});
