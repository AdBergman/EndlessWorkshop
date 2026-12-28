import { render } from "@testing-library/react";
import { usePlaceOfWindow } from "./usePlaceOfWindow";

/** jsdom has no layout: the page is as long as the test says, and its part begins where the test says. */
let long: number;
let partAt: number;
let grow: () => void;
const scrollTo = vi.fn<(to: ScrollToOptions) => void>(({ top }) => void (window.scrollY = top!));

function Page() {
  usePlaceOfWindow();
  return (
    <main>
      <h2 id="units">Units</h2>
    </main>
  );
}

/** Opens the page as a browser does it: "reload", or "navigate" for a link. */
function open(type: string) {
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type } as unknown as PerformanceEntry]);
  window.scrollY = 0;
  return render(<Page />);
}
function leave(page: ReturnType<typeof open>) {
  window.dispatchEvent(new Event("pagehide"));
  page.unmount();
}
const growTo = (height: number) => {
  long = height;
  grow();
};

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  [long, partAt] = [5000, 1000];
  scrollTo.mockClear();
  vi.stubGlobal("scrollTo", scrollTo);
  vi.stubGlobal("ResizeObserver", class {
    constructor(onSize: () => void) {
      grow = onSize;
    }
    observe() {}
    disconnect() {
      grow = () => undefined;
    }
  });
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockImplementation(() => long);
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => ({ top: partAt - window.scrollY }) as DOMRect);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.scrollY = 0;
  history.scrollRestoration = "auto";
});

describe("a window that is loaded again", () => {
  const readTo = (top: number) => {
    const page = open("navigate");
    window.scrollY = top;
    leave(page);
  };

  it("shows its old place as soon as the page is long enough, and never the end of a short one", () => {
    readTo(3000);
    expect(history.scrollRestoration).toBe("manual");
    open("reload");
    growTo(900);
    expect(scrollTo).not.toHaveBeenCalled();
    growTo(5000);
    expect(window.scrollY).toBe(3000);
    // Only then Back is the business of the browser again.
    expect(history.scrollRestoration).toBe("manual");
    vi.advanceTimersByTime(1000);
    expect(history.scrollRestoration).toBe("auto");
  });

  it("stays at the same part when what stands before it has another height", () => {
    readTo(3000);
    partAt = 400;
    open("reload");
    growTo(5000);
    expect(window.scrollY).toBe(2400);
    partAt = 700;
    grow();
    expect(window.scrollY).toBe(2700);
  });

  it("leaves a reader alone who does something first", () => {
    readTo(3000);
    open("reload");
    window.dispatchEvent(new Event("wheel"));
    growTo(5000);
    expect(window.scrollY).toBe(0);
  });

  it("keeps the place when it is loaded again before it was found", () => {
    readTo(3000);
    leave(open("reload"));
    open("reload");
    growTo(5000);
    expect(window.scrollY).toBe(3000);
  });

  it("begins at the top when somebody opens the same address by a link", () => {
    readTo(3000);
    grow = () => undefined;
    open("navigate");
    growTo(5000);
    expect(window.scrollY).toBe(0);
    expect(history.scrollRestoration).toBe("auto");
  });
});
