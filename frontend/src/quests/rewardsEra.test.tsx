import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { info } from "@/game/answers/info";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import { forgetAll } from "@/game/load";

const map = "/quests?faction=Faction_Reed";

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/quests") return Response.json(quests);
    if (path === "/info") return Response.json(info);
    if (path.startsWith("/quests/stories/")) return Response.json(questStory);
    return path === "/quests/Story_Reed_1_Next" ? Response.json(quest) : new Response(null, { status: 404 });
  });
});
afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  await screen.findByRole("main");
  await act(async () => undefined);
  return { goTo: (to: string | number) => act(async () => router.navigate(to as string)) };
}

const rewardsFor = () => screen.getByRole<HTMLSelectElement>("combobox", { name: "Rewards for" });
const chosen = () => rewardsFor().selectedOptions[0].text;
const choose = (name: string) => act(async () => userEvent.selectOptions(rewardsFor(), name));
const press = (target: Element) => act(async () => userEvent.click(target));
const menuButton = () => document.querySelector(".site-mine")!;
async function chooseInMenu(era: number) {
  await press(menuButton());
  await press(await screen.findByRole("button", { name: `Era ${era}` }));
}

describe("the Era that the rewards of quests are for", () => {
  it("changes nothing but the quests, and is still there after a look at another page", async () => {
    const { goTo } = await openAt(map);
    await choose("Era 2");

    expect(chosen()).toBe("Era 2");
    expect(menuButton()).toHaveTextContent(/^My faction$/);
    expect(localStorage.getItem("myGame")).toBeNull();

    expect(screen.getByRole("main")).toHaveTextContent("+200 Copper in Era 2");

    await goTo("/quests/Story_Reed_1_Next");
    await goTo("/quests");
    expect(chosen()).toBe("Era 2");
    await goTo("/info");
    await goTo(-1);
    expect(chosen()).toBe("Era 2");
    await choose("every Era");
  });

  it("begins with the Era of My faction, and a new one there takes the place of the choice", async () => {
    localStorage.setItem("myGame", JSON.stringify({ era: 3 }));
    await openAt(map);
    expect(chosen()).toBe("Era 3");

    await choose("every Era");
    expect(chosen()).toBe("every Era");
    await chooseInMenu(1);
    expect(chosen()).toBe("Era 1");
    await chooseInMenu(3);
    expect(chosen()).toBe("Era 3");
  });

  it("is still there when the page is loaded again", async () => {
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: "reload" } as PerformanceNavigationTiming]);
    await openAt(map);
    await choose("Era 2");
    window.dispatchEvent(new Event("pagehide"));
    vi.resetModules();

    const { useKeptRewardsEra } = await import("./rewardsEra");
    const seen: unknown[] = [];
    const Seen = () => {
      seen.push(useKeptRewardsEra()[0]);
      return null;
    };
    render(<Seen />);
    expect(seen).toEqual([2]);
  });
});
