import { render, screen } from "@testing-library/react";
import { info } from "@/game/answers/info";
import { forgetAll } from "@/game/load";
import InfoPage from "./InfoPage";

beforeEach(forgetAll);
afterEach(() => vi.unstubAllGlobals());

it("says of which version of the game the numbers are", async () => {
  vi.stubGlobal("fetch", async () => Response.json(info));
  render(<InfoPage />);
  expect(await screen.findByText("Data of game version 9.9.1")).toBeInTheDocument();
});

it("says what the site is also without an answer", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
  render(<InfoPage />);
  expect(screen.getByRole("heading", { level: 1, name: "Endless Workshop" })).toBeInTheDocument();
  expect(screen.getByText(/independent fan project/)).toBeInTheDocument();
  expect(screen.queryByText(/game version/)).not.toBeInTheDocument();
});
