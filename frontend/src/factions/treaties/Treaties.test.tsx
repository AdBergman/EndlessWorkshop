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

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  Element.prototype.scrollIntoView = () => undefined;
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

/** The list comes when its tab is opened. */
async function arrived() {
  await screen.findByRole("button", { name: /^Filters/ });
  await act(async () => undefined);
}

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
  if (address !== "/factions") await arrived();
  return router;
}

const press = (target: Element) => act(async () => userEvent.click(target));
const page = () => within(screen.getByRole("main"));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const rows = () => page().getAllByRole("row").map((row) => [...row.children].map(wordsOf));
const names = () => page().getAllByRole("rowheader").flatMap((name) => wordsOf(name.querySelector("[data-opens]")) ?? []);
const rowOf = (name: string) => page().getByRole("rowheader", { name: new RegExp(`^${name}`) }).closest("tr")!;
const needsOf = (name: string) => [...rowOf(name).children[2].querySelectorAll("p")].map(wordsOf);

const open = (name: string) => press(rowOf(name).querySelector("[data-opens]")!);
const details = () => within(page().getByRole("region", { name: "Treaty details" }));
/** What stands under the title of one of its sections. */
const section = (title: string) => wordsOf(details().getByRole("heading", { name: title }).closest("section")!.lastElementChild);
const fact = (name: string) => wordsOf(details().getByText(name, { selector: "dt" }).nextElementSibling);

const listed = "/factions?view=treaties";

describe("the list of the treaties", () => {
  it("says by which other name the game calls a treaty", async () => {
    answer.treaties[0].alsoCalled = "The game also calls it: Old Handshake.";
    await openAt("/factions?view=treaties");
    await open(answer.treaties[0].ref.name);
    expect(details().getByText("The game also calls it: Old Handshake.")).toBeInTheDocument();
  });

  it("says what each one does, needs and costs, by when one can use it and who decides", async () => {
    const paidIn = answer.treaties[0].toPropose.paidIn.name;
    await openAt("/factions");
    await press(page().getByRole("link", { name: "Treaties" }));
    await arrived();
    expect(rows()).toEqual([
      ["Treaty", "Effect", "Requires", "Propose", "Revoke"],
      ["Treaties 1 in peace, both sides sign, all free to propose"],
      [
        "Lamp Loan12 turns, Also in a truce",
        "You lend a lamp. You hope.+2 Vision on the lamp",
        "One of you is not the Owl CourtGround Lens (proposer)" +
          "Instead of all that: the trait Sweet Talk of the Lantern Guild and the Reed Folk, from Twin Mirror in Era 3 or the quest A Lost Slipper",
        "Free",
        `3 ${paidIn}`,
      ],
      ["Declarations 2 in peace, one side alone"],
      [
        "Cold PorridgeNo set end",
        "Served without a word.",
        "–",
        `7 ${paidIn}`,
        "Cannot be revoked",
      ],
      [
        "Polite NodDuration: Not known, Also in a war or a truce",
        "Nobody has to stop walking.",
        "–",
        "Free",
        "Free",
      ],
      ["War 1 only during a war, none can be revoked, each gives a truce of 4 turns"],
      [
        "Loud Bell",
        "Everybody stops to listen.+1.5 Dust for you and −3 Influence for the other empire per Coral that the non-Aspect empire exploits" +
          "+50% for the one who has the trait Sweet Talk",
        "Your public opinion about the other empire is −30 or higherYour war score is higher than theirs. By how much is not known",
        `40 ${paidIn}`,
        "Cannot be revoked",
      ],
    ]);
    expect(page().getByText("4 treaties")).toBeInTheDocument();
    // The heading of the group says it, so it is only heard in the row.
    const free = (name: string) => within(rowOf(name)).getAllByText("Free")[0];
    expect(free("Lamp Loan").closest(".heard")).not.toBeNull();
    expect(free("Polite Nod").closest(".heard")).toBeNull();
  });

  it("names each price on a phone, where no title stands over it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    await openAt(listed);
    const paidIn = answer.treaties[0].toPropose.paidIn.name;
    expect(rowOf("Cold Porridge")).toHaveTextContent(`Propose 7 ${paidIn}Cannot be revoked`);
    expect(rowOf("Lamp Loan")).toHaveTextContent(`Revoke 3 ${paidIn}`);
  });

  it("says under its row what follows from one, and what changes its prices", async () => {
    const [porridge, , bell] = answer.treaties;
    await openAt(listed);
    await open("Lamp Loan");
    expect(section("Public opinion")).toBe("Of each other: +7 for 10 turns");
    expect(fact("Revoke")).toBe(`3 ${porridge.toPropose.paidIn.name}28 at opinion 100, 1 at −100twice as much at night`);

    await open("Cold Porridge");
    expect(section("Public opinion")).toBe("Of you: −60 for 9 turns with them, −25 for 11 turns with all others");
    expect(section("Ends")).toBe("Your Lamp Loan with them");

    await open("Loud Bell");
    expect(section("Tribute")).toContain(`60 ${bell.tribute!.paidIn.name} and 4 more for each point between the two war scores`);
    expect(section("Ends")).toBe("The war, with a truce of 4 turns after it");
    expect(section("Not certain")).toMatch(/^Not certain if it is possible in a truce|^If it is possible in a truce/);
    expect(fact("Propose")).toContain("90 at opinion 100, 25 at −30twice as much during a truce");

    await act(async () => userEvent.keyboard("{Escape}"));
    expect(page().queryByRole("region", { name: "Treaty details" })).not.toBeInTheDocument();
  });

  it("has the values of the game's files once, under what follows from one", async () => {
    answer.treaties[1].inFiles = "values";
    await openAt(listed);
    await open("Lamp Loan");
    const values = details().getByText("Values in the game's files");
    expect(values.compareDocumentPosition(details().getByText("Copy the key"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("begins with how its price changes where nothing else follows from one", async () => {
    Object.assign(answer.treaties[1], { opinions: [], ends: [], notCertain: [], tribute: undefined, truce: undefined });
    await openAt(listed);
    await open("Lamp Loan");
    expect(details().getAllByRole("heading").map(wordsOf)).toContain("Price changes");
    expect(fact("Revoke")).toContain("28 at opinion 100, 1 at −100");
  });

  it("says once what holds for every price", async () => {
    const tide = { text: "from noon on, that times the hours so far", factions: [] };
    for (const { toPropose, toRevoke } of answer.treaties) {
      for (const price of [toPropose, toRevoke]) if (price?.highest) Object.assign(price, { most: 1500, changes: [tide] });
    }
    await openAt(listed);
    expect(page().getByText(/^Prices at Normal speed/).parentElement).toHaveTextContent(
      "Prices at Normal speed, before discounts, at a public opinion of 0. In a price, public opinion is what your people think of the other empire." +
        "From noon on, every price is multiplied by the hours so far." +
        `At Normal speed none goes above 1,500 ${answer.treaties[0].toPropose.paidIn.name}.` +
        "Discounts:20% off all with the status Wide Awake for 8 turns100% off Cold Porridge with the trait Stare",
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
    expect(wordsOf(rowOf("Cold Porridge").children[0])).toBe("Cold PorridgeNo set end, One side alone");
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
    expect(page().getByText('No treaty matches "soup spoon".')).toBeInTheDocument();
    await press(page().getByRole("button", { name: "Remove the filter “soup spoon”" }));
    expect(names()).toHaveLength(4);
    expect(router.state.location.search).toBe("?view=treaties");
  });

  it("can be only those for a war", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Filters" }));
    await press(page().getByRole("button", { name: "War 1" }));
    expect(names()).toEqual(["Loud Bell"]);
    expect(page().getByRole("heading", { level: 1, name: "1 of 4 treaties" })).toBeInTheDocument();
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
    expect(page().getByText(/You cannot propose/)).toHaveTextContent(
      "Owl Court: You cannot propose 3 of the 4 treaties, their rows say why. " +
        "Others can still declare 1 of them to you, the other 2 are muted.",
    );
    expect(needsOf("Cold Porridge")).toEqual(["You cannot sign it: you have the trait Stare"]);
    expect(needsOf("Polite Nod")).toEqual(["You cannot declare it: only for the Reed Folk", "Only with the Reed Folk or the Lantern Guild"]);
    expect(needsOf("Loud Bell")).toEqual([
      "You cannot declare it: only with the trait Hum, which the Reed Folk begin with",
      "Others can declare it to you",
    ]);
    expect(needsOf("Lamp Loan")[0]).toBe("One of you is not the Owl Court");
    expect(names().filter((name) => rowOf(name).className.includes("closed"))).toEqual(["Cold Porridge", "Polite Nod"]);
  });

  it("says nothing about a faction that can use all of them", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: { key: "Faction_Reed", name: "Reed Folk" } }));
    await openAt(listed);
    expect(page().queryByText(/You cannot/)).toBeNull();
  });
});

describe("the address of a treaty", () => {
  it("opens its row", async () => {
    await openAt(`${listed}&open=Declaration_Compliment`);
    expect(rowOf("Polite Nod")).toHaveAttribute("aria-current", "true");
    expect(details().getByRole("heading", { name: "Public opinion" })).toBeInTheDocument();
  });

  it("is where a row leads that names another treaty", async () => {
    const router = await openAt(`${listed}&q=porridge&open=Declaration_UnjustifiedWar`);
    await press(details().getByRole("link", { name: "Lamp Loan" }));
    expect(router.state.location.search).toBe("?view=treaties&open=Treaty_Lamp_Loan");
    expect(names()).toHaveLength(4);
    expect(rowOf("Lamp Loan")).toHaveAttribute("aria-current", "true");
  });

  it("shows the whole list, and says so, where it names no treaty of today", async () => {
    await openAt(`${listed}&open=Treaty_Of_Nobody`);
    expect(page().getByText(/not in the game any more/)).toHaveTextContent("The treaty of this address is not in the game any more.");
    expect(names()).toHaveLength(4);
  });
});
