import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { Tabs } from "./Tabs";

function Page() {
  const { pathname } = useLocation();
  const tab = (name: string, address: string, found?: number) => ({ name, address, found, current: pathname === address });
  // Every part has a line of its own with the tabs in it.
  return <Tabs key={pathname} label="Parts of Cities" tabs={[tab("Improvements", "/", 3), tab("Districts", "/districts")]} isMenuOnPhone />;
}

const open = () =>
  render(
    <MemoryRouter>
      <Page />
      <p>Everything else</p>
    </MemoryRouter>,
  );
const nav = () => within(screen.getByRole("navigation", { name: "Parts of Cities" }));

afterEach(() => vi.unstubAllGlobals());

it("are side by side where there is room", () => {
  open();
  expect(nav().getAllByRole("link").map(({ textContent }) => textContent)).toEqual(["Improvements (3)", "Districts"]);
  expect(nav().queryByRole("button")).not.toBeInTheDocument();
});

it("are one button on a phone, with the name of the open one, and the keyboard stays at it", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  open();
  expect(nav().queryByRole("link")).not.toBeInTheDocument();
  await userEvent.click(nav().getByRole("button", { name: "Improvements" }));
  expect(nav().getByRole("link", { name: "Improvements (3)" })).toHaveAttribute("aria-current", "page");
  await userEvent.click(nav().getByRole("link", { name: "Districts" }));
  expect(nav().getByRole("button", { name: "Districts" })).toHaveFocus();
  expect(nav().queryByRole("link")).not.toBeInTheDocument();

  await userEvent.keyboard("{Enter}");
  expect(nav().getAllByRole("link")).toHaveLength(2);
  await userEvent.keyboard("{Escape}");
  expect(nav().queryByRole("link")).not.toBeInTheDocument();
  await userEvent.keyboard("{Enter}");
  await userEvent.click(screen.getByText("Everything else"));
  expect(nav().getByRole("button")).toHaveAttribute("aria-expanded", "false");
});
