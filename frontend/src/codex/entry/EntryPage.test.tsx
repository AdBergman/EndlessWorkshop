import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { effects } from "@/game/answers/effects";
import { thingAskedFor } from "@/game/answers/thingAskedFor";
import { thingCouncil } from "@/game/answers/thingCouncil";
import { thingInTheFiles } from "@/game/answers/thingInTheFiles";
import { thingPopulation } from "@/game/answers/thingPopulation";
import { thingStatus } from "@/game/answers/thingStatus";
import { thingTerm } from "@/game/answers/thingTerm";
import { thingTrait } from "@/game/answers/thingTrait";
import { words } from "@/game/answers/words";
import type { ThingAnswer } from "@/game/codexTypes";
import { forgetAll } from "@/game/load";
import type { Ref } from "@/game/types";
import { thingIcon } from "../thingIcon";
import icons from "../thingIcons.json";

const flash: ThingAnswer = {
  ref: { kind: "ability", key: "Ability_Flash", name: "Sudden Flash" },
  text: [{ text: "Everybody blinks." }],
  brings: [{ ref: thingStatus.ref, reaches: ["target"], lasts: "round" }],
};

/** What the server has. A test can add to it, and take away. */
const answers = new Map<string, unknown>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  answers.clear();
  for (const thing of [thingStatus, thingTerm, thingTrait, flash]) has(thing);
  answers.set("/api/game/effects", effects);
  answers.set("/api/game/words", words);
  vi.stubGlobal("fetch", async (address: string) => {
    const answer = answers.get(address);
    return answer ? Response.json(answer) : new Response(null, { status: address.includes("/things/") ? 404 : 500 });
  });
});

afterEach(() => vi.unstubAllGlobals());

const has = (thing: ThingAnswer) => answers.set(`/api/game/things/${thing.ref.key}`, thing);
const entryOf = ({ key }: Pick<Ref, "key">) => `/codex?view=entry&entry=${key}`;

async function openAt(...addresses: string[]) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: addresses });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await screen.findByRole("main");
  await act(async () => undefined);
  return () => router.state.location.pathname + router.state.location.search;
}

/** What stands under a heading, up to the end of its part. */
const under = (name: RegExp) => screen.getByRole("heading", { name }).parentElement!;

describe("an entry of the Codex", () => {
  it("says whose skill it is where the skill has the name of its ability", async () => {
    const skill = (key: string, faction?: string) => ({
      kind: "heroSkill" as const,
      key,
      name: flash.ref.name,
      faction: faction ? { kind: "majorFaction" as const, key: faction, name: faction } : undefined,
    });
    has({ ...flash, whoHas: [skill("Skill_1", "Lanterns"), skill("Skill_2", "Moths")] });
    await openAt(entryOf(flash.ref));
    expect(await screen.findByText("A Hero's skill")).toBeInTheDocument();
    expect(under(/^Owners/)).toHaveTextContent("A Hero's skill (2) of Lanterns and Moths");
  });

  it("does not say that a skill is only of one faction where a class has it too", async () => {
    const lanterns = { kind: "majorFaction", key: "Lanterns", name: "Lanterns" } as const;
    const skill = { kind: "heroSkill", name: flash.ref.name } as const;
    has({ ...flash, whoHas: [{ ...skill, key: "Skill_1" }, { ...skill, key: "Skill_2", faction: lanterns }] });
    await openAt(entryOf(flash.ref));
    expect(await screen.findByText("A Hero's skill")).toBeInTheDocument();
    expect(under(/^Owners/)).toHaveTextContent("A Hero's skill (2) of Lanterns and others");
  });

  it("says of a population what it needs, and what enough of it brings", async () => {
    has(thingPopulation);
    await openAt(entryOf(thingPopulation.ref));

    expect(screen.getByText(/^Eats 8 Soup each turn\. Base food cost: 80 Soup\. Not every faction feeds them: with the Lantern Guild/)).toBeInTheDocument();
    const steps = within(under(/Bonuses/)).getAllByRole("listitem");
    expect(steps[0]).toHaveTextContent("With 2+1 Lamp Cap");
    expect(under(/Bonuses/)).toHaveTextContent("With 6the Lantern Guild: 5Unlocks Long Perch");
    expect(screen.queryByRole("heading", { name: /Unlocks/ })).not.toBeInTheDocument();
  });

  it("says of a status what it does, how it ends, and what brings it to whom", async () => {
    await openAt(entryOf(thingStatus.ref));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Dazzled");
    expect(screen.getByText("Negative status on a Unit, in battle")).toBeInTheDocument();
    expect(screen.getByText(/It ends with the Battle Round/)).toHaveTextContent(
      "It ends with the Battle Round. Shaded makes immune.",
    );
    await waitFor(() => expect(document.title).toBe("Dazzled · Status | Endless Legend 2"));
    expect(under(/^Source/)).toHaveTextContent("Sudden Flashwhen attacking: on the target; when defending: on enemy Units beside it, for the Battle RoundUnitsSpark");
    expect(under(/^Spread by/)).toHaveTextContent("Only from a Unit that has it already.");
    expect(under(/^Removed by/)).toHaveTextContent("Hand Mirrorfrom itself and friendly Units beside it");
    expect(under(/^Conflicts/)).toHaveTextContent("Overridden byDazzled, badly");
  });

  it("names what brings a status for longer than the rest, and says why nobody has that", async () => {
    const [cause] = thingStatus.broughtBy!;
    const slap: Ref = { kind: "ability", key: "Ability_Slap", name: "Slap" };
    const [bite, dark] = ["Bite", "Dark"].map((name): Ref => ({ kind: "ability", key: name, name }));
    has({
      ...thingStatus,
      broughtBy: [
        cause,
        { by: slap, lasts: "battle", reaches: ["target"], origin: "notKnown" },
        { by: bite, lasts: "round", origin: "nothing" },
        { by: dark, lasts: "round", ruleOfBattle: true },
      ],
    });
    await openAt(entryOf(thingStatus.ref));
    expect(await screen.findByText(/It ends with the Battle Round/)).toHaveTextContent("(Slap: with the Battle)");
    const rows = within(under(/^Source/)).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^Sudden Flash/),
      "Slapon the target, until the Battle endsOwners: Not known.",
      "Bitefor the Battle RoundOwners: Not known.",
      "Darkfor the Battle RoundA rule of battle: every Unit has it.",
    ]);
  });

  it("says what is different about others of the same name", async () => {
    const other = (key: string, kind: Ref["kind"] = "ability"): Ref => ({ kind, key, name: flash.ref.name });
    has({
      ...flash,
      whoHas: [other("D", "heroSkill")],
      sameName: [
        { ref: other("D", "heroSkill"), saysNothingElse: true },
        { ref: other("A"), says: [{ text: [{ text: "Nobody blinks." }] }] },
        { ref: other("B"), saysNothingElse: true, whoHas: [{ kind: "hero", key: "Hero_Ember", name: "Ember" }] },
        { ref: other("C", "status"), on: "unit", inBattle: true, origin: "nothing" },
        { ref: other("E"), onlyADraft: true },
      ],
    });
    await openAt(entryOf(flash.ref));
    await screen.findByRole("heading", { name: /^Same name/ });
    expect(under(/^Same name/)).toHaveTextContent(
      "AbilityNobody blinks." +
        "AbilityThe game says the same about it.Owners: Ember" +
        "Status on a Unit, in battleNo descriptionOwners: Not known." +
        "AbilityNot known: the game's own text is a draft.",
    );
  });

  it("says why nothing stands there that brings it", async () => {
    has({ ref: thingStatus.ref, status: { on: "empire", good: true, turns: 3 }, origin: "nothing" });
    await openAt(entryOf(thingStatus.ref));
    expect(await screen.findByText("Status on an Empire, for 3 turns")).toBeInTheDocument();
    expect(screen.getByText("No description")).toBeInTheDocument();
    expect(under(/^Source/)).toHaveTextContent("Not known. Nothing in the game's files gives it");
  });

  it("does not say that the game is silent where it has a draft", async () => {
    has({ ref: thingStatus.ref, onlyADraft: true, brings: [{ ref: flash.ref, onlyADraft: true }] });
    await openAt(entryOf(thingStatus.ref));
    expect(await screen.findAllByText("Not known: the game's own text is a draft.")).toHaveLength(2);
    expect(screen.queryByText("No description")).not.toBeInTheDocument();
  });

  it("says a name once, says how many have it, and brings the rest with a press", async () => {
    const units = Array.from({ length: 10 }, (_, index): Ref => ({ kind: "unit", key: `Unit_${index}`, name: `Moth ${index % 9}` }));
    has({ ...flash, whoHas: units });
    await openAt(entryOf(flash.ref));
    const who = await screen.findByRole("heading", { name: "Owners 10" });
    expect(who.parentElement).toHaveTextContent("Moth 0 (2), Moth 1, Moth 2, Moth 3, Moth 4, Moth 5 and 3 more");
    await userEvent.click(screen.getByRole("button", { name: "3 more" }));
    expect(who.parentElement).toHaveTextContent("Moth 7 and Moth 8 Show fewer");
    expect(screen.getByRole("button", { name: "Show fewer" })).toHaveFocus();
  });

  it("names who has a trait, and what brings a status for longer than it says itself", async () => {
    const reed: Ref = { kind: "minorFaction", key: "Minor_Reed", name: "Reed Folk" };
    has({
      ref: thingStatus.ref,
      status: { on: "settlement", good: true, turns: 10 },
      broughtBy: [
        { by: thingTrait.ref, who: [reed] },
        { by: { kind: "quest", key: "Quest_Night", name: "Night Watch" }, forGood: true },
      ],
    });
    await openAt(entryOf(thingStatus.ref));
    await screen.findByRole("heading", { level: 1 });
    expect(under(/^Source/)).toHaveTextContent(`${thingTrait.ref.name} (Reed Folk)`);
    expect(under(/^Source/)).toHaveTextContent("Night Watch (until removed)");
  });

  it("says who has an effect in the Council without a page of their own", async () => {
    has(thingCouncil);
    await openAt(entryOf(thingCouncil.ref));

    expect(screen.getByText(thingCouncil.councilor!)).toBeInTheDocument();
    const who = under(/^Owners 5$/);
    expect(who).toHaveTextContent("A random Notable of the Owl Court can have it from Era 1 on, but only in an empire with their affinity.");
    expect(who).toHaveTextContent("A random Notable can have it from Era 3 on.");
    expect(who).toHaveTextContent("The Slipperer has it, a Hero from the quest Afraid of the Dark (answer “Light a candle”).");
    expect(screen.getByRole("link", { name: "Afraid of the Dark" })).toHaveAttribute("href", "/quests/Quest_Dark");
  });

  it("says which random Notables cannot have an effect in the Council", async () => {
    const [{ of: owls }] = thingCouncil.council!.random;
    has({ ref: thingCouncil.ref, council: { random: [{ era: 2, notOf: owls }], heroes: [] } });
    await openAt(entryOf(thingCouncil.ref));

    expect(under(/^Owners$/)).toHaveTextContent(
      "A random Notable can have it from Era 2 on, but not one of the Owl Court in an empire with their affinity.",
    );
  });

  it("says which answer brings something", async () => {
    const quest: Ref = { kind: "quest", key: "Quest_Night", name: "Night Watch" };
    has({ ...thingTrait, broughtBy: [{ by: quest, answer: "Sleep" }, { by: quest, answer: "Wake" }] });
    await openAt(entryOf(thingTrait.ref));
    await screen.findByRole("heading", { level: 1 });
    expect(under(/^Source/)).toHaveTextContent("QuestsNight Watch (“Sleep” or “Wake”)In quotes: the choice that gives it.");
    expect(under(/^Required by/)).toHaveTextContent("TreatiesLamp Loan");
  });

  it("leads from one entry to the next and back by name, also after a walk through the list", async () => {
    const address = await openAt(entryOf(flash.ref));
    await userEvent.click(await screen.findByRole("link", { name: "Dazzled" }));
    expect(address()).toBe(entryOf(thingStatus.ref));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveFocus();

    has({ ref: { kind: "status", key: "Status_Shaded", name: "Shaded" }, status: { on: "unit", inBattle: true, good: true } });
    const list = screen.getByRole("navigation", { name: "Statuses in battle" });
    const here = within(list).getByRole("link", { current: "page" });
    expect(here).toHaveTextContent("Dazzled");
    here.focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");
    await waitFor(() => expect(address()).toBe(entryOf({ key: "Status_Shaded" })));
    await userEvent.click(screen.getByRole("link", { name: "Back to Sudden Flash" }));
    await waitFor(() => expect(address()).toBe(entryOf(flash.ref)));
  });

  it("opens what took the place of an old key, and what has a page of its own there", async () => {
    answers.set("/api/game/things/Term_Old", { ref: { ...thingTerm.ref, key: "Term_Old" }, page: thingTerm.ref } satisfies ThingAnswer);
    const address = await openAt(entryOf({ key: "Term_Old" }));
    await waitFor(() => expect(address()).toBe(entryOf(thingTerm.ref)));
    expect(under(/^Mentioned in/)).toHaveTextContent("UnitsBeaconTreatiesLamp Loan");
  });

  it("folds a long list of what mentions it behind the first names", async () => {
    const names = ["Beacon", "Heron", "Lamp", "Loom", "Raft", "Rope"];
    has({ ...thingTerm, namedIn: names.map((name) => ({ kind: name < "L" ? "unit" : "technology", key: name, name })) });
    await openAt(entryOf(thingTerm.ref));
    await screen.findByRole("heading", { level: 1 });
    const part = under(/^Mentioned in/);
    expect(part).toHaveTextContent("Mentioned in 6Beacon, Heron and Lamp3 moreTechnologiesLoom, Raft and Rope");
    expect(within(part).getByText("3 more").closest("details")).not.toHaveAttribute("open");
  });

  it("says what depends on it, by the condition", async () => {
    has(thingAskedFor);
    await openAt(entryOf(thingAskedFor.ref));
    await screen.findByRole("heading", { level: 1 });
    expect(under(/^Interactions/)).toHaveTextContent("If the target has the status Dazzled, badlyUnkind Word");
  });

  it("has at the right of a wide window what else has to do with it, which stands before its tale in a small one", async () => {
    has({ ...thingAskedFor, lore: [{ text: "Nobody lit it twice." }] });
    const order = async () => {
      forgetAll();
      await openAt(entryOf(thingAskedFor.ref));
      const words = (await screen.findByRole("article")).textContent;
      return ["Interactions", "Conflicts", "Nobody lit it twice.", thingAskedFor.ref.key].toSorted((one, other) => words.indexOf(one) - words.indexOf(other));
    };
    expect(await order()).toEqual(["Interactions", "Conflicts", "Nobody lit it twice.", thingAskedFor.ref.key]);
    cleanup();

    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("min-width"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    expect(await order()).toEqual(["Nobody lit it twice.", "Interactions", "Conflicts", thingAskedFor.ref.key]);
  });

  it("says of a trait which quests ask for it, and what it keeps away", async () => {
    const quest: Ref = { kind: "quest", key: "Quest_Nap", name: "A Short Nap" };
    has({ ...thingTrait, askedForBy: [{ by: [{ by: quest }] }, { by: [{ by: thingTerm.ref }] }] });
    await openAt(entryOf(thingTrait.ref));
    expect(await screen.findByRole("heading", { name: /^Interactions/ })).toHaveTextContent("2");
    expect(under(/^Interactions/)).toHaveTextContent("A quest asks for itQuestsA Short NapAn effect is about itWordsCopper");
    expect(under(/^Exclusive with/)).toHaveTextContent("TreatiesPolite Nod");
  });

  it("has the numbers of the game's files for who opens them", async () => {
    const files = `/api/game/things/${thingStatus.ref.key}/files`;
    has({ ...thingStatus, inFiles: "values" });
    await openAt(entryOf(thingStatus.ref));
    const fold = (await screen.findByText("Values in the game's files")).parentElement!;
    await userEvent.click(within(fold).getByText("Values in the game's files"));
    expect(await within(fold).findByRole("alert")).toHaveTextContent("The values could not be loaded.");

    answers.set(files, { ...thingInTheFiles, askedForBy: thingAskedFor.askedForBy });
    await userEvent.click(within(fold).getByRole("button", { name: "Try again" }));
    const rows = await within(fold).findAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Yawns add 1200",
      "Songs add a share of -0.2",
      "Light subtract 0.5 × min((OwlCount - 1), LampCount)",
      "Naps at least LampCount",
      "Sleep multiply by 0",
    ]);
    expect(fold).toHaveTextContent("Only this record's own changes.");
    expect(fold).toHaveTextContent("InteractionsIf the target has the status Dazzled, badlyAbilitiesUnkind Word");
  });

  it("does not offer them where there is nothing", async () => {
    await openAt(entryOf(thingStatus.ref));
    expect(await screen.findByRole("button", { name: "Copy the key" })).toBeInTheDocument();
    expect(screen.queryByText("Values in the game's files")).not.toBeInTheDocument();
  });

  it("tells what the game's texts say otherwise", async () => {
    has({
      ...thingTerm,
      alsoCalled: "The game also calls it: Pennies.",
      outOfDate: { heading: "The game's glossary, out of date", text: [{ text: "Only for owls." }] },
    });
    await openAt(entryOf(thingTerm.ref));
    expect(await screen.findByText("The game also calls it: Pennies.")).toBeInTheDocument();
    const old = screen.getByRole("heading", { name: "The game's glossary, out of date" });
    expect(old.closest("section")).toHaveTextContent("Only for owls.");
  });

  it("says that a key is not in the game, and that an answer did not come", async () => {
    await openAt(entryOf({ key: "Nobody" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This is not in the game any more, or has another name.");
  });

  it("keeps the list when an entry does not come, and tries again", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
    await openAt(entryOf(thingTerm.ref));
    expect(await screen.findByRole("alert")).toHaveTextContent("This could not be loaded.");
    vi.stubGlobal("fetch", async (address: string) => Response.json(answers.get(address)));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Copper");
  });
});

it("every icon of an ability or a status has its file", () => {
  const files = Object.keys(import.meta.glob("/public/svg/**/*.svg"));
  expect(files.length).toBeGreaterThan(0);
  const missing = Object.keys(icons).filter((key) => !files.includes(`/public${thingIcon(key)}`));
  expect(missing).toEqual([]);
});
