import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/** A window that has just loaded the site, on the page with this address. */
async function openWindow(address: string) {
  cleanup();
  vi.resetModules();
  const { KeptFold } = await import("./KeptFold");
  render(
    <MemoryRouter initialEntries={[address]}>
      <KeptFold id="moss" title="Moss">
        Grows slowly.
      </KeptFold>
    </MemoryRouter>,
  );
  return screen.getByRole("group");
}

describe("a fold", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is still open after loading the window again, but not on a page that somebody opens", async () => {
    const fold = await openWindow("/quests");
    (fold as HTMLDetailsElement).open = true;
    fold.dispatchEvent(new Event("toggle"));
    window.dispatchEvent(new Event("pagehide"));

    const how = vi.spyOn(performance, "getEntriesByType");
    how.mockReturnValue([{ type: "reload" } as unknown as PerformanceEntry]);
    expect(await openWindow("/quests")).toHaveAttribute("open");
    expect(await openWindow("/quests?faction=Faction_Reed")).not.toHaveAttribute("open");
    how.mockReturnValue([{ type: "navigate" } as unknown as PerformanceEntry]);
    expect(await openWindow("/quests")).not.toHaveAttribute("open");
  });
});
