import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { treaties } from "@/game/answers/treaties";
import type { TreatiesAnswer, TreatyCondition } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";
import type { Ref } from "@/game/types";

let answer: TreatiesAnswer;
const scrolled = vi.fn<(element: Element) => void>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  scrolled.mockReset();
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled(this);
  };
  answer = structuredClone(treaties);
  vi.stubGlobal("fetch", async (address: string) => {
    const answers: Record<string, unknown> = { "/info": info, "/factions": factions, "/treaties": answer };
    return Response.json(answers[address.replace("/api/game", "")]);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await screen.findByRole("heading", { level: 1 });
  await act(async () => undefined);
  return router;
}

const press = (target: Element) => act(async () => userEvent.click(target));
const page = () => within(screen.getByRole("main"));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const rows = () => page().getAllByRole("row").map((row) => [...row.children].map(wordsOf));
const names = () => page().getAllByRole("rowheader").flatMap((name) => wordsOf(name.querySelector("th > strong")) ?? []);
const rowOf = (name: string) => page().getByRole("rowheader", { name: new RegExp(`^${name}`) }).closest("tr")!;
const needsOf = (name: string) => [...rowOf(name).children[2].querySelectorAll("p")].map(wordsOf);

const listed = "/factions?view=treaties";

describe("the list of the treaties", () => {
  it("says what each one does, needs and costs, by when one can use it and who decides", async () => {
    const [, , bell] = answer.treaties;
    await openAt("/factions");
    await press(page().getByRole("link", { name: "Treaties" }));
    expect(rows()).toEqual([
      ["Treaty", "What it does", "What it needs first", "Price"],
      ["In peace, both sides sign 1 all free to propose"],
      [
        "Lamp Loan12 turns · Also in a truce",
        "You lend a lamp. You hope.+2 Vision on the lampPublic opinion of each other: +7 for 10 turns",
        "One of you is not the Owl CourtGround Lens researched by the one who proposes" +
          "Instead of all that: the trait Sweet Talk of the Lantern Guild and the Reed Folk, from Twin Mirror in Era 3 or the quest A Lost Slipper",
        `To revoke3 ${answer.treaties[0].toPropose.paidIn.name}28 at opinion 100, 1 at −100twice as much at night`,
      ],
      ["In peace, you decide alone 2"],
      [
        "Cold PorridgeNo set end",
        "Served without a word.Public opinion of you: −60 for 9 turns with them, −25 for 11 turns with all othersEnds your Lamp Loan with them",
        "Nothing",
        `To propose7 ${answer.treaties[0].toPropose.paidIn.name}Cannot be revoked`,
      ],
      [
        "Polite NodHow long: Not known · Also in a war or a truce",
        "Nobody has to stop walking.Public opinion of each other: +4 for 5 turns, +8 for 5 turns from the 3rd recent one on" +
          "When you revoke it: −5 for 9 turns with themHow much is not clear from the data.",
        "Nothing",
        "FreeFree to revoke",
      ],
      ["During a war 1 none can be revoked, each brings a truce of 4 turns"],
      [
        "Loud Bell",
        "Everybody stops to listen.+1.5 Dust for you and −3 Influence for the other empire per Coral that the non-Aspect empire exploits" +
          "The game's tooltip says: +1.5 Loud Bell per Coral+50% for the one who has the trait Sweet Talk" +
          "This amount comes from the game's own rules; not yet seen in play." +
          `Tribute: 60 ${bell.tribute!.paidIn.name} and 4 more for each point between the two war scores, times the number of Tidefalls so far plus 1, at most 900` +
          "Not certain if it is possible in a truce: its rule forbids it, but it has a price for that.",
        "Your public opinion about the other empire is −30 or higherYour war score is higher than theirs. By how much is not known",
        `To propose40 ${answer.treaties[0].toPropose.paidIn.name}90 at opinion 100, 25 at −30twice as much during a trucehalf as much if you have the trait Stare (the Owl Court)`,
      ],
    ]);
    expect(page().getByText("4 treaties")).toBeInTheDocument();
  });

  it("says once what holds for every price", async () => {
    const tide = { text: "from noon on, that times the hours so far", factions: [] };
    for (const { toPropose, toRevoke } of answer.treaties) {
      for (const price of [toPropose, toRevoke]) if (price?.highest) Object.assign(price, { most: 1500, changes: [tide] });
    }
    await openAt(listed);
    expect(page().getByText(/^Prices at Normal speed/)).toHaveTextContent(
      "Prices at Normal speed, before discounts, at a public opinion of 0. In a price, public opinion is what your people think of the other empire. " +
        "From noon on, every price is multiplied by the hours so far. " +
        `At Normal speed none goes above 1,500 ${answer.treaties[0].toPropose.paidIn.name}. ` +
        "Discounts: 20% off all with the status Wide Awake for 8 turns; 100% off Cold Porridge with the trait Stare.",
    );
    expect(page().getByRole("table")).not.toHaveTextContent("the hours so far");
  });

  it("leaves the words that a whole group begins with out of its rows", async () => {
    answer.treaties[0].text = [{ text: "Triggering it will cool the soup." }];
    answer.treaties[3].text = [{ text: "Triggering it will bend the neck." }];
    await openAt(listed);
    expect(rowOf("Cold Porridge").children[1]).toHaveTextContent(/^Cool the soup\./);
    expect(rowOf("Polite Nod").children[1]).toHaveTextContent(/^Bend the neck\./);
  });

  it("says in the group for a war who decides, where that differs", async () => {
    Object.assign(answer.treaties[0], { notIn: ["Peace"], signedByBoth: false });
    await openAt(listed);
    expect(wordsOf(rowOf("Cold Porridge").children[0])).toBe("Cold PorridgeNo set end · You decide alone");
    expect(wordsOf(rowOf("Loud Bell").children[0])).toBe("Loud BellBoth sides sign");
  });

  it.each([
    ["porridge", ["Cold Porridge"]],
    ["vision", ["Lamp Loan"]],
    ["owl court", ["Lamp Loan", "Loud Bell"]],
    ["war score", ["Loud Bell"]],
    ["lamp loan", ["Lamp Loan", "Cold Porridge"]],
  ])("finds what the table says: %s", async (words, found) => {
    await openAt(`${listed}&q=${words}`);
    expect(names()).toEqual(found);
    expect(page().getByText(`${found.length} of 4 treaties`)).toBeInTheDocument();
  });

  it("says when there is nothing", async () => {
    const router = await openAt(`${listed}&q=soup spoon`);
    const nothing = page().getByText(/^Nothing found/);
    expect(nothing).toHaveTextContent("Nothing found for “soup spoon”.");
    await press(within(nothing).getByRole("button", { name: "Reset" }));
    expect(names()).toHaveLength(4);
    expect(router.state.location.search).toBe("?view=treaties");
  });

  it("mutes what is never for the faction of the reader, and says why and what others can still declare to it", async () => {
    const owl: Ref = { kind: "majorFaction", key: "Faction_Owl", name: "Owl Court" };
    const reed: Ref = { kind: "majorFaction", key: "Faction_Reed", name: "Reed Folk" };
    const lantern: Ref = { kind: "majorFaction", key: "Faction_Lantern", name: "Lantern Guild" };
    const [porridge, loan, bell, nod] = answer.treaties;
    const [, stare] = loan.conditions;
    const asked: TreatyCondition = { ...stare, side: "proposer", thing: undefined, factions: [reed], mustNot: false };
    porridge.conditions = [{ ...stare, side: "proposer" }, stare];
    nod.conditions = [asked, { ...asked, side: "other", factions: [reed, lantern] }];
    porridge.signedByBoth = true;
    bell.conditions = [{ ...asked, thing: { kind: "trait", key: "Trait_Hum", name: "Hum" } }];
    bell.signedByBoth = false;
    localStorage.setItem("myGame", JSON.stringify({ faction: owl }));
    await openAt(listed);
    expect(page().getByText(/never yours to propose/)).toHaveTextContent(
      "Owl Court: 3 of the 4 treaties are never yours to propose, and their rows say why. " +
        "Others can still declare 1 of them to you; the other 2 are muted.",
    );
    expect(needsOf("Cold Porridge")).toEqual(["Never yours to sign: you have the trait Stare"]);
    expect(needsOf("Polite Nod")).toEqual(["Never yours to declare: only for the Reed Folk", "Only with the Reed Folk or the Lantern Guild"]);
    expect(needsOf("Loud Bell")).toEqual([
      "Never yours to declare: only with the trait Hum, which the Reed Folk begin with",
      "Others can declare it to you",
    ]);
    expect(needsOf("Lamp Loan")[0]).toBe("One of you is not the Owl Court");
    expect(names().filter((name) => rowOf(name).className.includes("closed"))).toEqual(["Cold Porridge", "Polite Nod"]);
  });

  it("says nothing about a faction that can use all of them", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: { key: "Faction_Reed", name: "Reed Folk" } }));
    await openAt(listed);
    expect(page().queryByText(/never yours/i)).toBeNull();
  });
});

describe("the address of a treaty", () => {
  it("marks its row and brings it into view", async () => {
    await openAt(`${listed}&open=Declaration_Compliment`);
    expect(rowOf("Polite Nod")).toHaveAttribute("aria-current", "true");
    expect(document.activeElement).toBe(rowOf("Polite Nod").children[0]);
    expect(scrolled).toHaveBeenLastCalledWith(rowOf("Polite Nod").children[0]);
  });

  it("is where a row leads that names another treaty, also a second time", async () => {
    const router = await openAt(`${listed}&q=porridge`);
    await press(within(rowOf("Cold Porridge")).getByRole("link", { name: "Lamp Loan" }));
    expect(router.state.location.search).toBe("?view=treaties&open=Treaty_Lamp_Loan");
    expect(names()).toHaveLength(4);
    expect(scrolled).toHaveBeenLastCalledWith(rowOf("Lamp Loan").children[0]);

    scrolled.mockReset();
    await press(within(rowOf("Cold Porridge")).getByRole("link", { name: "Lamp Loan" }));
    expect(scrolled).toHaveBeenLastCalledWith(rowOf("Lamp Loan").children[0]);
  });

  it("shows the whole list, and says so, where it names no treaty of today", async () => {
    await openAt(`${listed}&open=Treaty_Of_Nobody`);
    expect(page().getByText(/not in the game any more/)).toHaveTextContent("The treaty of this address is not in the game any more.");
    expect(names()).toHaveLength(4);
    expect(scrolled).not.toHaveBeenCalled();
  });
});
