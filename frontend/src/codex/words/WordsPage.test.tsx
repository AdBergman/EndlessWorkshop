import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { words } from "@/game/answers/words";
import { forgetAll } from "@/game/load";

vi.mock("@/pages/CodexPage", () => ({ default: () => <main>The old Codex</main> }));

let isThere = true;

beforeEach(() => {
  forgetAll();
  isThere = true;
  vi.stubGlobal("fetch", async (address: string) =>
    address.endsWith("/words") && isThere ? Response.json(words) : new Response(null, { status: 500 }),
  );
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  await act(async () => undefined);
  return () => router.state.location.pathname + router.state.location.search;
}

const rows = () => screen.getAllByRole("row").map((row) => row.textContent);
const box = () => screen.getByRole("searchbox", { name: "Search by word or meaning" });

describe("Words", () => {
  it("is a dictionary under its letters, and a word opens the rest of it under its row", async () => {
    const address = await openAt("/codex?view=words");
    expect(await screen.findByRole("heading", { name: "C" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Words/ })).toHaveAttribute("aria-current", "page");
    expect(rows()).toContain("CopperSwept up by every wick.");
    expect(screen.getAllByRole("link", { name: "wick" })[0]).toHaveAttribute("href", "/codex?view=entry&entry=BattleWick");

    await userEvent.click(screen.getByRole("button", { name: "Copper" }));
    expect(address()).toBe("/codex?view=words&open=GameDust");
    expect(await screen.findByRole("link", { name: "The page of Copper" })).toHaveAttribute("href", "/codex?view=entry&entry=GameDust");
  });

  it("has all letters behind the one that stays in view, on a phone", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    await openAt("/codex?view=words");
    const letter = await screen.findByRole("button", { name: "C" });
    await userEvent.click(letter);
    expect(letter).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("navigation", { name: "Letters" })).not.toBeInTheDocument();

    await userEvent.click(letter);
    await userEvent.click(within(screen.getByRole("navigation", { name: "Letters" })).getByRole("link", { name: "G" }));
    expect(screen.queryByRole("navigation", { name: "Letters" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "G" }).closest("th")).toHaveFocus();
  });

  it("finds a sentence further down, keeps the question in the address, and goes on with the keyboard", async () => {
    const address = await openAt("/codex?view=words");
    await screen.findByRole("heading", { name: "C" });
    await userEvent.type(box(), "cup");

    expect(rows().slice(1)).toEqual(["GentleBrings a cup."]);
    expect(address()).toBe("/codex?view=words&q=cup");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`1 of ${words.words.length} words`);
    expect(screen.queryByRole("navigation", { name: "Letters" })).not.toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "Gentle" })).toHaveFocus();
  });

  it("leads on to the whole Codex when no word has it", async () => {
    await openAt("/codex?view=words&q=moth%20king");
    expect(await screen.findByText(/No word matches “moth king”/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /in the whole Codex/ })).toHaveAttribute("href", "/codex?q=moth+king");
  });

  it("can be asked for again when it did not come", async () => {
    isThere = false;
    await openAt("/codex?view=words");
    const again = await screen.findByRole("button", { name: "Try again" });
    isThere = true;
    await userEvent.click(again);
    expect(await screen.findByRole("button", { name: "Copper" })).toBeInTheDocument();
  });
});
