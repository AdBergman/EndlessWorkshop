import { inventedReport } from "./inventedReport";
import { readReport } from "./readReport";

/** The module as a new page of the same window has it. */
async function newPage(how: "navigate" | "reload") {
  vi.resetModules();
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: how } as unknown as PerformanceEntry]);
  const { setLoadedReport, useLoadedReport } = await import("./loadedReport");
  const { renderHook } = await import("@testing-library/react");
  return { setLoadedReport, loaded: () => renderHook(() => useLoadedReport()).result.current };
}

function open(file: unknown, fileName: string, you: number) {
  const reading = readReport(JSON.stringify(file));
  if (!("report" in reading)) throw new Error(reading.problem);
  return { fileName, report: reading.report, you };
}

const leave = () => window.dispatchEvent(new Event("pagehide"));

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("the report that is open", () => {
  it("is still there after a reload, with who the reader played, and not in a window that opens the page", async () => {
    const first = await newPage("navigate");
    expect(first.loaded()).toBeNull();
    first.setLoadedReport(open(inventedReport, "mine.json", 3));
    expect(sessionStorage).toHaveLength(0);
    leave();

    const again = (await newPage("reload")).loaded();
    expect(again).toMatchObject({ fileName: "mine.json", you: 3, report: { gameId: "EL2_Zyxgame", lastTurn: 5 } });
    expect((await newPage("navigate")).loaded()).toBeNull();
  });

  it("does not come back as the one before it when it is too big for the browser", async () => {
    const page = await newPage("navigate");
    page.setLoadedReport(open(inventedReport, "older.json", 0));
    leave();
    page.setLoadedReport(open({ ...inventedReport, gameId: "Newer" }, "newer.json", 0));
    vi.spyOn(Object.getPrototypeOf(sessionStorage), "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    leave();
    expect((await newPage("reload")).loaded()).toBeNull();
  });
});
