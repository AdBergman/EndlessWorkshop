import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { effects } from "@/game/answers/effects";
import { forgetAll } from "@/game/load";
import { thingIcon } from "../thingIcon";

// Of all invented ones only these have a picture.
vi.mock("../thingIcon", () => ({ thingIcon: vi.fn() }));
const withPicture = ["Status_Dazzled", "Status_Shaded"];

let isThere = true;

// The page loads it once its list stands.
beforeAll(() => import("../entry/EntryInRow"));

beforeEach(() => {
  forgetAll();
  isThere = true;
  vi.mocked(thingIcon).mockImplementation((key) => (withPicture.includes(key) ? `/svg/${key}.svg` : undefined));
  vi.stubGlobal("fetch", async (address: string) =>
    address.endsWith("/effects") && isThere ? Response.json(effects) : new Response(null, { status: 500 }),
  );
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  await act(async () => undefined);
  return () => router.state.location.pathname + router.state.location.search;
}

const head = (name: RegExp) => screen.getByRole("button", { name });
const row = (name: string) => screen.getByRole("button", { name }).closest("tr")!;
const names = () => [...document.querySelectorAll("tbody [data-opens]")].map(({ textContent }) => textContent);

describe("Abilities and statuses", () => {
  it("begins with what stands on a Unit in a battle, with everything that it does and who brings it", async () => {
    await openAt("/codex?view=effects");
    await screen.findByRole("button", { name: "Dazzled" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`${effects.effects.length} abilities and statuses`);
    expect(head(/^Statuses in battle/)).toHaveAttribute("aria-expanded", "true");
    expect(row("Dazzled")).toHaveTextContent("Negative, at most for the Battle Round");
    expect(row("Dazzled")).toHaveTextContent("While dazzled:−2 Range");
    expect(row("Dazzled")).toHaveTextContent("1 Ability1 Unit");
    expect(row("Shaded")).toHaveTextContent("No description");

    expect(screen.queryByRole("button", { name: "Broth" })).not.toBeInTheDocument();
    await userEvent.click(head(/^Statuses of a City or Camp/));
    expect(row("Wide Awake")).toHaveTextContent("8 turns");
    await userEvent.click(head(/^Statuses of a City or Camp/));
    expect(screen.queryByRole("button", { name: "Broth" })).not.toBeInTheDocument();
  });

  it("shows them as icons, the negative ones first, and by name what has no picture", async () => {
    const address = await openAt("/codex?view=effects");
    await userEvent.click(await screen.findByRole("switch", { name: "Only icons" }));
    expect(address()).toBe("/codex?view=effects&show=icons");
    const icons = within(document.querySelector<HTMLElement>("main section")!).getAllByRole("listitem");
    expect(icons.map((item) => item.textContent)).toEqual(["Dazzled, negative", "Shaded"]);
    expect(screen.getByText(/^Without an icon:/)).toHaveTextContent("Without an icon: Dazzled, badly");
    expect(screen.getByRole("link", { name: "Shaded" })).toHaveAttribute("href", "/codex?view=entry&entry=Status_Shaded");
  });

  it("shows one group alone, open, under its own name", async () => {
    const skills = effects.effects.filter(({ group }) => group === "activeSkill").map(({ ref }) => ref.name);
    await openAt("/codex?view=effects&group=activeSkill");
    expect(await screen.findByRole("heading", { level: 1, name: `${skills.length} active skills` })).toBeInTheDocument();
    expect(names()).toEqual(skills);
    expect(screen.getByRole("link", { name: /^Active Skills/ })).toHaveAttribute("aria-current", "page");
  });

  it("opens every group that a search finds something in", async () => {
    await openAt("/codex?view=effects&q=range");
    expect(await screen.findByRole("button", { name: "Kindle" })).toBeInTheDocument();
    expect(names()).toEqual(["Dazzled", "Kindle"]);
  });

  it("keeps what one asks for in the address, and says what is outside it", async () => {
    const address = await openAt("/codex?view=effects");
    await screen.findByRole("button", { name: "Dazzled" });
    // A fold in the contents, which are open already.
    const fold = screen.getByRole("button", { name: "Filters" });
    expect(fold).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(fold);
    await userEvent.click(within(screen.getByRole("group", { name: "Ability effect" })).getByRole("button", { name: /^Teleport/ }));
    expect(address()).toBe("/codex?view=effects&does=teleport");
    expect(names()).toEqual(["Hand Mirror"]);

    await userEvent.type(screen.getByRole("searchbox"), "dazzled");
    await userEvent.click(await screen.findByRole("button", { name: /outside these filters/ }));
    expect(names()).toContain("Dazzled");
  });

  it("can be asked for again when it did not come", async () => {
    isThere = false;
    await openAt("/codex?view=effects");
    const again = await screen.findByRole("button", { name: "Try again" });
    isThere = true;
    await userEvent.click(again);
    expect(await screen.findByRole("button", { name: "Dazzled" })).toBeInTheDocument();
  });
});
