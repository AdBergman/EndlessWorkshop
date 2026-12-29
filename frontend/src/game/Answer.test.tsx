import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { use } from "react";
import { Answer } from "./Answer";
import { forgetAll, load } from "./load";

const fetchMock = vi.fn<typeof fetch>();

const answer = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init);

function Names({ path }: { path: string }) {
  return <p>{use(load<{ names: string[] }>(path)).names.join(", ")}</p>;
}

const show = (path = "/names") =>
  act(async () =>
    render(
      <Answer of="names">
        <Names path={path} />
      </Answer>,
    ),
  );

beforeEach(() => {
  forgetAll();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.version;
});

describe("an answer of the game data", () => {
  it("is asked for once, however many places read it", async () => {
    fetchMock.mockImplementation(async () => answer({ names: ["Ferris"] }));
    await show();
    await show();
    expect(screen.getAllByText("Ferris")).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/game/names");
  });

  it("that failed stays failed until the reader tries again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockResolvedValueOnce(answer({}, { status: 500 }));
    await show();
    expect(screen.getByRole("alert")).toHaveTextContent("The names could not be loaded.");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(answer({ names: ["Ferris"] }));
    await act(async () => userEvent.click(screen.getByRole("button", { name: "Try again" })));
    expect(screen.getByText("Ferris")).toBeInTheDocument();
  });

  it("that is a whole page has the look and the title of one when it fails, too", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(answer({}, { status: 500 }));
    await act(async () =>
      render(
        <Answer of="page" isWholePage>
          <Names path="/names" />
        </Answer>,
      ),
    );
    expect(screen.getByRole("main")).toHaveClass("page");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("The page could not be loaded");
    await act(async () => userEvent.click(screen.getByRole("button", { name: "Try again" })));
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
  });

  it("comes back with every other one that failed when the reader tries again at one of them", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockImplementation(async () => answer({}, { status: 500 }));
    await show("/names");
    await show("/places");
    fetchMock.mockImplementation(async (path) => answer({ names: [String(path)] }));
    await act(async () => userEvent.click(screen.getAllByRole("button", { name: "Try again" })[1]));
    expect(screen.getByText("/api/game/names")).toBeInTheDocument();
    expect(screen.getByText("/api/game/places")).toBeInTheDocument();
  });

  it("leads whoever tried again to its heading, or to the button when it failed again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockImplementation(async () => answer({}, { status: 500 }));
    await act(async () =>
      render(
        <>
          <button>Menu</button>
          <main>
            <Answer of="names">
              <div>
                <h2>Names</h2>
                <Names path="/names" />
              </div>
            </Answer>
          </main>
        </>,
      ),
    );
    const tryAgain = () => screen.getByRole("button", { name: "Try again" });
    // It takes the keyboard from nobody who did not ask.
    expect(document.body).toHaveFocus();
    await act(async () => userEvent.click(tryAgain()));
    expect(tryAgain()).toHaveFocus();

    fetchMock.mockImplementation(async () => answer({ names: ["Ferris"] }));
    await act(async () => userEvent.click(tryAgain()));
    expect(screen.getByRole("heading", { name: "Names" })).toHaveFocus();
  });

  it("leaves whoever went on while it was on the way where they are", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockResolvedValueOnce(answer({}, { status: 500 }));
    await act(async () =>
      render(
        <>
          <button>Menu</button>
          <Answer of="names">
            <h2>Names</h2>
            <Names path="/names" />
          </Answer>
        </>,
      ),
    );
    let come = (_: Response) => {};
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (come = resolve)));
    await act(async () => userEvent.click(screen.getByRole("button", { name: "Try again" })));
    await act(async () => userEvent.click(screen.getByRole("button", { name: "Menu" })));
    await act(async () => come(answer({ names: ["Ferris"] })));
    expect(screen.getByText("Ferris")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
  });

  it("carries the version of the page, and is not drawn when the site has another one by now", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    document.documentElement.dataset.version = "a1-b2";
    fetchMock.mockResolvedValueOnce(answer({ names: ["Old"] }, { headers: { "X-Site-Version": "a1-b2" } }));
    fetchMock.mockResolvedValueOnce(answer({ names: ["New"] }, { headers: { "X-Site-Version": "a1-c3" } }));

    await show("/names");
    expect(screen.getByText("Old")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/game/names?v=a1-b2");

    await show("/names?of=units");
    expect(fetchMock).toHaveBeenLastCalledWith("/api/game/names?of=units&v=a1-b2");
    expect(screen.queryByText("New")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The site was updated.");
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
  });
});
