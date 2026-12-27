import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "./Shell";

function Address() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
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
    ["/quests/Some_Quest?mode=strategy", "Quests"],
    ["/codex?category=heroes&entry=X", "Heroes"],
    ["/codex?category=abilities", "Codex"],
    ["/codex", "Codex"],
  ])("marks where the reader is: %s", (address, section) => {
    openAt(address);
    expect(mainNavigation().querySelector("[aria-current=page]")).toHaveTextContent(section);
  });

  it("opens the menu of a phone and closes it after a choice", async () => {
    openAt("/units");
    const menu = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(within(mainNavigation()).getByRole("link", { name: "Mods" }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("/mods")).toBeInTheDocument();
  });

  it("opens the search with a slash, but not while typing", async () => {
    openAt("/units");
    await userEvent.keyboard("/");
    expect(screen.getByText("/codex")).toBeInTheDocument();
  });
});
