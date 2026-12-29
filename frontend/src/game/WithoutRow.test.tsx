import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { forgetAll } from "./load";
import { WithoutRow } from "./WithoutRow";

const found: Record<string, number> = { "Lantern Guild Wick": 2 };
const answers = vi.fn((path: string) => {
  const q = new URL(path, "http://site").searchParams.get("q");
  return Promise.resolve(q === null ? new Response("", { status: 404 }) : Response.json({ q, all: found[q] ?? 0, kinds: [], hits: [] }));
});

beforeEach(() => vi.stubGlobal("fetch", answers));
afterEach(() => {
  vi.unstubAllGlobals();
  forgetAll();
});

const open = (thing: string) => act(async () => render(<WithoutRow thing={thing} />, { wrapper: MemoryRouter }));

it("leads from an entry that is gone to what a search finds for the words of its key", async () => {
  await open("Unit_LanternGuild_Wick_02");
  expect(screen.getByText("Entry not found. Check the address, or search.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Search for “Lantern Guild Wick”" })).toHaveAttribute("href", "/codex?q=Lantern+Guild+Wick");
});

it("offers no search that finds nothing", async () => {
  await open("Unit_Nobody");
  expect(screen.getByText(/^Entry not found/)).toBeInTheDocument();
  expect(answers.mock.calls.at(-1)![0]).toContain("q=Nobody");
  expect(screen.queryByRole("link")).toBeNull();
});
