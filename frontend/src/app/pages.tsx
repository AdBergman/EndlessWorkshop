import type { ComponentType } from "react";
import { load } from "@/game/load";

type Page = { default: ComponentType };

/**
 * The code of every page, loaded when somebody goes there or points at its link. A new page asks for its data at the
 * same time, so that the one does not wait for the other.
 */
export const pages = {
  factions: page(() => import("@/factions/FactionsPage"), "/factions"),
  faction: page(() => import("@/factions/FactionPage"), "/factions"),
  units: page(() => import("@/units/UnitsPage"), "/units"),
  tech: page(() => import("@/technologies/TechnologiesPage"), "/technologies"),
  cities: page(() => import("@/cities/CitiesPage"), "/cities", "/info"),
  heroes: page(() => import("@/heroes/HeroesPage"), "/heroes"),
  contents: page(() => import("@/codex/contents/ContentsPage"), "/codex"),
  entry: page(() => import("@/codex/entry/EntryPage")),
  words: page(() => import("@/codex/words/WordsPage"), "/words"),
  effects: page(() => import("@/codex/effects/EffectsPage"), "/effects"),
  winning: page(() => import("@/codex/WinningPage"), "/winning"),
  quests: page(() => import("@/quests/QuestsPage"), "/quests"),
  summary: page(() => import("@/report/ReportPage"), "/info"),
  /** The Codex as it was, to be looked at beside the new one: "/codex?old=1". */
  oldCodex: page(() => old(import("@/pages/CodexPage"))),
  /** The game report as it was, to be looked at beside the new one: "/summary?old=1". */
  oldSummary: page(() => old(import("@/components/GameSummary/GameSummaryPage"))),
  mods: page(() => import("@/mods/ModsPage")),
  /** Mods as it was: "/mods?old=1". */
  oldMods: page(() => old(import("@/pages/ModsPage"))),
  info: page(() => import("@/info/InfoPage")),
  /** Info as it was: "/info?old=1". */
  oldInfo: page(() => old(import("@/components/InfoPage/InfoPage"))),
  adminImport: page(() => old(import("@/components/AdminImport/AdminImportPage"))),
};

/**
 * For lazy() of React. It shows "Loading" for 0.3 seconds at least, so that the word does not flash, and it does that also
 * for a promise that is already kept. So once a page is there with its data, whoever asks hears of it at once.
 */
function page(code: () => Promise<Page>, ...answers: string[]): () => Promise<Page> {
  let there: Page | undefined;
  return () => {
    if (there) return keptAlready(there);
    const data = answers.map((path) => load(path));
    const coming = code();
    // Without its data the page would only show "Loading" itself, and maybe for a moment.
    Promise.all([coming, ...data]).then(
      ([page]) => (there = page),
      () => undefined,
    );
    return coming;
  };
}

/** A promise that does not wait for the end of what is going on, as every other one does. */
const keptAlready = (page: Page): Promise<Page> =>
  Object.assign(Promise.resolve(page), { then: (onKept?: (page: Page) => unknown) => onKept?.(page) }) as Promise<Page>;

/** Puts a page that is not rebuilt yet into the surroundings it still needs. */
async function old(code: Promise<Page>): Promise<Page> {
  const [{ default: Page }, { default: OldPage }] = await Promise.all([code, import("./OldPage")]);
  return {
    default: () => (
      <OldPage>
        <Page />
      </OldPage>
    ),
  };
}
