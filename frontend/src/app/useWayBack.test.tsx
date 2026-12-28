import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Link, Route, Routes, useNavigate } from "react-router-dom";
import { Arrival, Shell } from "./Shell";

/** The rows of the list come later. */
let isSlow: boolean;
let bring: () => void;
let visits = 0;

function List() {
  const [isThere, setThere] = useState(!isSlow);
  const navigate = useNavigate();
  useEffect(() => {
    bring = () => setThere(true);
  }, []);
  return (
    <main>
      <h1>List</h1>
      {isThere && (
        <>
          <Link to="/thing">Archer</Link>
          <Link to="/thing">Archer</Link>
          <details data-testid="fold">
            <summary>More</summary>
            <Link to="/thing">Heron</Link>
          </details>
          <aside data-testid="side" style={{ overflowY: "auto" }}>
            <Link to="/thing">Sentinel</Link>
          </aside>
          <button>Nothing</button>
          <select aria-label="Go to" value="" onChange={({ target }) => navigate(target.value)}>
            <option value="">Nowhere</option>
            <option value="/thing">A thing</option>
          </select>
        </>
      )}
      <Arrival />
    </main>
  );
}

const thing: ReactNode = (
  <main>
    <h1>Thing</h1>
    <input aria-label="Field" />
    <Arrival />
  </main>
);

function Site() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="list" element={<List />} />
          <Route path="thing" element={thing} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

const title = (name: string) => screen.findByRole("heading", { level: 1, name });
const goBack = async () => {
  act(() => window.history.back());
  await title("List");
};
/** What leads to a new step is remembered a moment later. */
const leaveBy = async (element: Element) => {
  await userEvent.click(element);
  expect(await title("Thing")).toHaveFocus();
  await act(async () => void (await new Promise((done) => setTimeout(done))));
};

beforeEach(() => {
  isSlow = false;
  // Every test begins at a step of its own.
  window.history.pushState({ key: `visit ${++visits}` }, "", "/list");
});

describe("the keyboard after Back", () => {
  it("is at the link that led away, also when another one says the same", async () => {
    render(<Site />);
    await leaveBy(screen.getAllByRole("link", { name: "Archer" })[1]);
    await goBack();
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Archer" })[1]).toHaveFocus());
  });

  it("opens the fold that it was in", async () => {
    render(<Site />);
    screen.getByTestId("fold").setAttribute("open", "");
    await leaveBy(screen.getByText("Heron"));
    await goBack();
    await waitFor(() => expect(screen.getByText("Heron")).toHaveFocus());
    expect(screen.getByTestId("fold")).toHaveAttribute("open");
  });

  it("is in view in a list that scrolls by itself", async () => {
    const rect = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return this.textContent === "Sentinel" && this.localName === "a" ? new DOMRect(0, 900, 80, 20) : new DOMRect(0, 0, 200, 500);
    });
    render(<Site />);
    await leaveBy(screen.getByText("Sentinel"));
    await goBack();
    await waitFor(() => expect(screen.getByText("Sentinel")).toHaveFocus());
    expect(screen.getByTestId("side").scrollTop).toBe(660);
    rect.mockRestore();
  });

  it("is at a list to choose from", async () => {
    render(<Site />);
    await userEvent.selectOptions(screen.getByLabelText("Go to"), "/thing");
    await title("Thing");
    await act(async () => void (await new Promise((done) => setTimeout(done))));
    await goBack();
    await waitFor(() => expect(screen.getByLabelText("Go to")).toHaveFocus());
  });

  it("waits for rows that come later, but not once the reader does something", async () => {
    render(<Site />);
    await leaveBy(screen.getAllByRole("link", { name: "Archer" })[0]);
    isSlow = true;
    await goBack();
    expect(await title("List")).toHaveFocus();
    act(() => bring());
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Archer" })[0]).toHaveFocus());

    await leaveBy(screen.getAllByRole("link", { name: "Archer" })[0]);
    await goBack();
    await userEvent.keyboard("{Shift}");
    act(() => bring());
    await act(async () => void (await new Promise((done) => setTimeout(done))));
    expect(await title("List")).toHaveFocus();
  });

  it("is at the title when no press led away", async () => {
    render(<Site />);
    await userEvent.click(screen.getByRole("button", { name: "Nothing" }));
    act(() => {
      window.history.pushState({ key: "typed" }, "", "/thing");
      window.dispatchEvent(new PopStateEvent("popstate", { state: { key: "typed" } }));
    });
    await title("Thing");
    await goBack();
    expect(await title("List")).toHaveFocus();
  });
});
