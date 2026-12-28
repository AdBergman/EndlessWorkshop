import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, type Location } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { effects } from "@/game/answers/effects";
import { words } from "@/game/answers/words";
import type { KindAnswer, ThingAnswer } from "@/game/codexTypes";
import { forgetAll } from "@/game/load";
import type { Hit, Kind, SearchAnswer } from "@/game/types";

vi.mock("@/pages/CodexPage", () => ({ default: () => <main>The old Codex</main> }));

const hit = (kind: Kind, name: string): Hit => ({ ref: { kind, key: name, name } });
const [lamp, wick, moth] = [hit("trait", "Lamp"), hit("action", "Wick"), hit("unit", "Moth")];

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  vi.stubGlobal("fetch", async (address: string) => {
    const { pathname, searchParams } = new URL(address, "http://localhost");
    if (pathname === "/api/game/effects") return Response.json(effects);
    if (pathname === "/api/game/words") return Response.json(words);
    if (pathname === "/api/game/codex/rows") return Response.json({ rows: [lamp, hit("trait", "Zeal")].map(({ ref }) => ({ ref })) } satisfies KindAnswer);
    if (pathname === "/api/game/search") {
      const q = searchParams.get("q") ?? "";
      return Response.json({ q, all: 40, kinds: [], hits: [lamp, wick, moth] } satisfies SearchAnswer);
    }
    const key = decodeURIComponent(pathname.split("/").at(-1)!);
    const { ref } = [lamp, wick].find((one) => one.ref.key === key) ?? hit("trait", key);
    return Response.json({ ref, text: [{ text: "See " }, { text: "Zeal", link: hit("trait", "Zeal").ref }] } satisfies ThingAnswer);
  });
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string | Location) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  const { unmount } = render(<RouterProvider router={router} />);
  await screen.findByRole("main");
  await act(async () => undefined);
  return { router, unmount };
}

const beside = (title: string) => screen.findByRole("navigation", { name: title });
const namesIn = (list: HTMLElement) => within(list).getAllByRole("link").map(({ textContent }) => textContent);
const hereIn = (list: HTMLElement) => within(list).getByRole("link", { current: "page" });
const title = () => screen.findByRole("heading", { level: 1 });

describe("what stands beside an entry", () => {
  it("is what was found, to be read one after the other, with the way back to the search", async () => {
    const { router } = await openAt("/codex?q=light");
    await userEvent.click(await screen.findByRole("link", { name: /^Lamp/ }));

    const list = await beside("The best 3 of 40");
    expect(namesIn(list)).toEqual(["LampTrait", "WickAction", "MothUnit, in Units"]);
    expect(await title()).toHaveFocus();

    hereIn(list).focus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await waitFor(async () => expect(await title()).toHaveTextContent("Wick"));
    // The next arrow goes on from here.
    expect(hereIn(list)).toHaveTextContent("Wick");
    expect(hereIn(list)).toHaveFocus();

    await userEvent.click(screen.getByRole("link", { name: "Back to “light”" }));
    await waitFor(() => expect(router.state.location.search).toBe("?q=light"));
  });

  it("is still that after a reload", async () => {
    const { router, unmount } = await openAt("/codex?q=light");
    await userEvent.click(await screen.findByRole("link", { name: /^Lamp/ }));
    await beside("The best 3 of 40");
    unmount();
    forgetAll();

    await openAt(router.state.location);
    expect(hereIn(await beside("The best 3 of 40"))).toHaveTextContent("Lamp");
  });

  it("is the list of its kind for whoever follows a link in a text", async () => {
    await openAt("/codex?q=light");
    await userEvent.click(await screen.findByRole("link", { name: /^Lamp/ }));
    await userEvent.click(await screen.findByRole("link", { name: "Zeal" }));
    expect(namesIn(await beside("Traits"))).toEqual(["Lamp", "Zeal"]);
    expect(screen.getByRole("link", { name: "Back to Lamp" })).toBeInTheDocument();
  });

  it.each([
    ["effects&q=dazzled", "Dazzled", "Back to “dazzled”"],
    ["effects&negative=1", "Dazzled", "Back to Abilities and statuses"],
    ["words&q=copper", "Copper", "Back to “copper”"],
  ])("is also what was found on %s", async (address, name, back) => {
    await openAt(`/codex?view=${address}`);
    await userEvent.click(await screen.findByRole("button", { name }));
    await userEvent.click(await screen.findByRole("link", { name: `The page of ${name}` }));
    const list = await beside(await screen.findByText(/^\d+ found$/).then(({ textContent }) => textContent!));
    expect(hereIn(list)).toHaveTextContent(name);
    expect(screen.getByRole("link", { name: back })).toBeInTheDocument();
  });
});
