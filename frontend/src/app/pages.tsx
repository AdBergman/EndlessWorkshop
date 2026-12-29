import type { ComponentType } from "react";
import { forgetFailed, load } from "@/game/load";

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
  mods: page(() => import("@/mods/ModsPage")),
  info: page(() => import("@/info/InfoPage")),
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
      // A click later asks again. By then whoever shows the failure already has said so, and keeps it.
      () => setTimeout(forgetFailed),
    );
    return coming;
  };
}

/** A promise that does not wait for the end of what is going on, as every other one does. */
const keptAlready = (page: Page): Promise<Page> =>
  Object.assign(Promise.resolve(page), { then: (onKept?: (page: Page) => unknown) => onKept?.(page) }) as Promise<Page>;
