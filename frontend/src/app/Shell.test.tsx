import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Fragment, type ReactNode } from "react";
import { createMemoryRouter, Link, MemoryRouter, Navigate, Route, RouterProvider, Routes, useLocation } from "react-router-dom";
import { info } from "@/game/answers/info";
import { forgetAll } from "@/game/load";
import { Arrival, Shell } from "./Shell";

beforeEach(() => {
  forgetAll();
  vi.stubGlobal("fetch", async () => Response.json(info));
});

afterEach(() => vi.unstubAllGlobals());

function Address() {
  const { pathname, search } = useLocation();
  return (
    <>
      <output>{pathname + search}</output>
      <input aria-label="Name of a build" />
      <input type="checkbox" aria-label="Compare" />
    </>
  );
}

const openAt = (address: string) =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route element={<Shell />}>
          <Route path="*" element={<Address />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const mainNavigation = () => screen.getByRole("navigation", { name: "Main navigation" });

describe("the frame around every page", () => {
  it.each([
    ["/units?open=X", "Units"],
    ["/cities?view=districts", "Cities"],
    ["/quests/Some_Quest?mode=strategy", "Quests"],
    ["/heroes?view=skills", "Heroes"],
    ["/factions/Faction_Reed#traits", "Factions"],
    ["/codex?category=abilities", "Codex"],
    ["/codex", "Codex"],
    ["/info", "Info"],
  ])("marks where the reader is: %s", (address, section) => {
    openAt(address);
    expect(mainNavigation().querySelector("[aria-current=page]")).toHaveTextContent(section);
  });

  it("says at its foot of which version of the game the numbers are", async () => {
    openAt("/units");
    expect(await screen.findByText("Data of game version 9.9.1")).toBeInTheDocument();
  });

  it("leaves it to Info to say that this is a fan project", () => {
    openAt("/units");
    expect(document.body).not.toHaveTextContent(/\bfan\b/i);
  });

  it("begins a new page at its top, and leaves the way back to the browser", async () => {
    const router = createMemoryRouter([{ element: <Shell />, children: [{ path: "*", element: <Address /> }] }], { initialEntries: ["/units"] });
    render(<RouterProvider router={router} />);
    const page = document.documentElement;
    page.scrollTop = 700;
    await act(() => router.navigate("/units?open=X"));
    expect(page.scrollTop).toBe(700);
    await act(() => router.navigate("/tech"));
    expect(page.scrollTop).toBe(0);
    page.scrollTop = 300;
    await act(() => router.navigate(-1));
    expect(page.scrollTop).toBe(300);
  });

  it("lets the keyboard go on at the title of a new page, unless it is somewhere else", async () => {
    const page = (title: string, more: ReactNode) => (
      <Fragment key={title}>
        <h1>{title}</h1>
        {more}
        <Arrival />
      </Fragment>
    );
    const field = <input aria-label="Build" autoFocus />;
    const children = [
      { index: true, element: <Navigate to="/units" replace /> },
      { path: "units", element: page("Units", <Link to="/tech">Bridge</Link>) },
      { path: "tech", element: page("Technologies", <Link to="/plan">Plan</Link>) },
      { path: "plan", element: page("Plan", field) },
    ];
    const router = createMemoryRouter([{ element: <Shell />, children }], { initialEntries: ["/"] });
    render(<RouterProvider router={router} />);
    expect(document.body).toHaveFocus();
    await userEvent.click(screen.getByRole("link", { name: "Bridge" }));
    expect(screen.getByRole("heading", { level: 1, name: "Technologies" })).toHaveFocus();
    await act(() => router.navigate(-1));
    expect(screen.getByRole("heading", { level: 1, name: "Units" })).toHaveFocus();
    // The bar stays, but its links lead into the page. Without going anywhere there is a button for that.
    await userEvent.click(within(mainNavigation()).getByRole("link", { name: "Tech" }));
    expect(screen.getByRole("heading", { level: 1, name: "Technologies" })).toHaveFocus();
    act(() => within(mainNavigation()).getByRole("link", { name: "Units" }).focus());
    await userEvent.click(screen.getByRole("button", { name: "Skip to the page" }));
    expect(screen.getByRole("heading", { level: 1, name: "Technologies" })).toHaveFocus();
    await act(() => router.navigate("/plan"));
    expect(screen.getByLabelText("Build")).toHaveFocus();
  });

  it("opens the menu of a phone and closes it after a choice", async () => {
    openAt("/units");
    const menu = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(within(mainNavigation()).getByRole("link", { name: "Mods" }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("/mods")).toBeInTheDocument();
    expect(menu).toHaveFocus();
  });

  it("goes back to the menu button when a reader leaves the menu with Escape", async () => {
    openAt("/units");
    const menu = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(menu);
    await userEvent.tab();
    expect(within(mainNavigation()).getByRole("link", { name: "Factions" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveFocus();
  });

  it("has only one thing open at a time", async () => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    openAt("/mods");
    const [menu, game] = ["Menu", "My faction"].map((name) => screen.getByRole("button", { name }));
    const open = () => [menu, game].map((button) => button.getAttribute("aria-expanded"));
    // With the keyboard: a press beside something closes it anyway.
    menu.focus();
    await userEvent.keyboard("{Enter}");
    game.focus();
    await userEvent.keyboard("{Enter}");
    expect(open()).toEqual(["false", "true"]);
    menu.focus();
    await userEvent.keyboard("{Enter}");
    expect(open()).toEqual(["true", "false"]);
    await userEvent.keyboard("/");
    expect(open()).toEqual(["false", "false"]);
    expect(screen.getByRole("dialog", { name: "Search all sections" })).toBeInTheDocument();
  });

  it("opens the search with a slash, but not while typing", async () => {
    // jsdom has no dialogs yet.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    openAt("/units");
    const name = screen.getByRole("textbox", { name: "Name of a build" });
    await userEvent.type(name, "a/b");
    expect(name).toHaveValue("a/b");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("checkbox", { name: "Compare" }));
    await userEvent.keyboard("/");
    const box = screen.getByRole("combobox", { name: "Search all sections" });
    expect(box).toHaveFocus();
    expect(box).toHaveValue("");
  });
});
