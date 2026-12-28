import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import ModsPage from "./ModsPage";

beforeEach(() => {
  // jsdom has no dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

const open = (address = "/mods") =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <ModsPage />
    </MemoryRouter>,
  );

it("leads to every download", () => {
  open();
  const addresses = screen.getAllByRole("link").map((link) => `${link.textContent}: ${link.getAttribute("href")}`);
  expect(addresses).toEqual([
    "Get BepInEx: https://github.com/BepInEx/BepInEx/releases",
    "View install steps: /mods#mods-installation",
    "Download Essentials Pack v1.0.0: https://github.com/AdBergman/EL2Mods/releases/tag/essentials-pack-v1.0.0",
    "Download Quest Recovery: https://github.com/AdBergman/EL2Mods/releases/tag/v1.1.0",
    "Game report: /summary",
    "Download End Game Report: https://github.com/AdBergman/EL2StatsMod/releases/tag/v1.1.0",
    "BepInEx releases: https://github.com/BepInEx/BepInEx/releases",
  ]);
});

it("goes to the steps of the installation from an address", () => {
  Element.prototype.scrollIntoView = vi.fn();
  open("/mods#mods-installation");
  expect(screen.getByRole("heading", { name: "Installation" })).toHaveFocus();
});

it("shows a picture in its own size, and closes it", async () => {
  open();
  await userEvent.click(screen.getByRole("button", { name: "Enlarge WorldGen screenshot: Late-game world shape" }));
  const dialog = screen.getByRole("dialog", { name: "Late-game world shape" });
  expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/graphics/mods/worldgen-4.webp");
  await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
