import type { ComponentType } from "react";
import { load } from "@/game/load";

type Page = { default: ComponentType };

/**
 * The code of every page, loaded when somebody goes there or points at its link. A new page asks for its data at the
 * same time, so that the one does not wait for the other.
 */
export const pages = {
  factions: () => {
    void load("/factions");
    return import("@/factions/FactionsPage");
  },
  units: () => {
    void load("/units");
    return import("@/units/UnitsPage");
  },
  tech: () => {
    void load("/technologies");
    return import("@/technologies/TechnologiesPage");
  },
  cities: () => {
    void load("/cities");
    void load("/info");
    return import("@/cities/CitiesPage");
  },
  heroes: () => {
    void load("/heroes");
    return import("@/heroes/HeroesPage");
  },
  codex: () => old(import("@/pages/CodexPage")),
  contents: () => {
    void load("/codex");
    return import("@/codex/contents/ContentsPage");
  },
  entry: () => import("@/codex/entry/EntryPage"),
  words: () => {
    void load("/words");
    return import("@/codex/words/WordsPage");
  },
  effects: () => {
    void load("/effects");
    return import("@/codex/effects/EffectsPage");
  },
  winning: () => {
    void load("/winning");
    return import("@/codex/WinningPage");
  },
  quests: () => import("@/quests/QuestsPage"),
  summary: () => {
    void load("/info");
    return import("@/report/ReportPage");
  },
  /** The game report as it was, to be looked at beside the new one: "/summary?old=1". */
  oldSummary: () => old(import("@/components/GameSummary/GameSummaryPage")),
  mods: () => old(import("@/pages/ModsPage")),
  info: () => old(import("@/components/InfoPage/InfoPage")),
  adminImport: () => old(import("@/components/AdminImport/AdminImportPage")),
};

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
