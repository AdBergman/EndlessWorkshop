import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { factions } from "@/game/answers/factions";
import { technologies } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { load } from "@/game/load";
import App from "./App";
import { pages } from "./pages";

const answers: Record<string, unknown> = { "/api/game/factions": factions, "/api/game/units": units };
/** Waits in the server for its turn. */
let held: { path: string; bring: () => void } | undefined;

beforeEach(() => {
  held = undefined;
  vi.stubGlobal("fetch", async (path: string) => {
    if (path === held?.path) await new Promise<void>((bring) => (held!.bring = bring));
    return path in answers ? Response.json(answers[path]) : new Response(null, { status: 503 });
  });
  window.history.replaceState(null, "", "/nowhere");
  render(<App />);
});

afterEach(() => vi.unstubAllGlobals());

const link = (name: string) => within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name });
const title = (name: string) => screen.queryByRole("heading", { level: 1, name });
const loading = () => screen.queryByText(/^Loading/);

// Nothing is waited for after a press: what these tests see is what the reader sees with the press.
it("draws a page with the press when it was there before", async () => {
  fireEvent.pointerEnter(link("Factions"));
  await act(async () => void (await Promise.all([pages.factions(), load("/factions")])));

  fireEvent.click(link("Factions"));
  expect(loading()).not.toBeInTheDocument();
  expect(title(`${factions.major.length} factions`)).toBeInTheDocument();
  expect(screen.getByText(factions.major[0].ref.name)).toBeInTheDocument();
});

it("says that a page is loading while its code or its data is on the way", async () => {
  fireEvent.click(link("Heroes"));
  expect(screen.getByText("Loading page")).toBeInTheDocument();

  held = { path: "/api/game/units", bring: () => undefined };
  fireEvent.pointerEnter(link("Units"));
  await act(async () => void (await pages.units()));
  fireEvent.click(link("Units"));
  expect(screen.getByText("Loading page")).toBeInTheDocument();
  await act(async () => held!.bring());
  expect(await screen.findByRole("heading", { level: 1, name: /^All \d+ units$/ })).toBeInTheDocument();
});

it("asks again with the press when the server was away while the pointer passed", async () => {
  fireEvent.pointerEnter(link("Tech"));
  await act(async () => void (await Promise.allSettled([pages.tech(), load("/technologies")])));
  await act(async () => new Promise((moment) => setTimeout(moment)));

  answers["/api/game/technologies"] = technologies;
  fireEvent.click(link("Tech"));
  expect(await screen.findByRole("heading", { level: 1, name: /\d+ technologies$/ })).toBeInTheDocument();
});
