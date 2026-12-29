import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { Tabs } from "./Tabs";

const tabs = (address: string) => <Tabs label="Parts" tabs={[{ name: "Cities", address, current: true }]} />;

it("keeps the keyboard at a tab whose part of the page has to load first, unless the reader has gone on", () => {
  const page = (content: ReactNode) => (
    <MemoryRouter>
      {content}
      <button>Search</button>
    </MemoryRouter>
  );
  const { rerender } = render(page(tabs("/a")));
  const tab = () => screen.getByRole("link", { name: "Cities" });
  tab().focus();
  rerender(page(<p>Loading</p>));
  rerender(page(tabs("/b")));
  expect(tab()).toHaveFocus();

  rerender(page(<p>Loading</p>));
  screen.getByRole("button", { name: "Search" }).focus();
  rerender(page(tabs("/a")));
  expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
});
