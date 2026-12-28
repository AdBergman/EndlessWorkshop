import { lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, type AppRouteSeoKey } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { MyGameContext, useKeptGame, useMyGame } from "@/game/myGame";
import type { Kind } from "@/game/types";
import { addressOf } from "./addresses";
import { pages } from "./pages";
import { firstSection, openingOf } from "./sections";
import { Shell } from "./Shell";
import { changed } from "./useAddress";
import "./theme.css";

const FactionsPage = lazy(pages.factions);
const UnitsPage = lazy(pages.units);
const HeroesPage = lazy(pages.heroes);
const TechnologiesPage = lazy(pages.tech);
const CitiesPage = lazy(pages.cities);
const CodexPage = lazy(pages.codex);
const QuestsPage = lazy(pages.quests);
const OldQuestsPage = lazy(pages.oldQuests);
const SummaryPage = lazy(pages.summary);
const ModsPage = lazy(pages.mods);
const InfoPage = lazy(pages.info);
const AdminImportPage = lazy(pages.adminImport);

export default function App() {
  return (
    // A step is drawn at once. In a transition a second quick change of a filter would build on the old address.
    <BrowserRouter useTransitions={false}>
      <AppRoutes />
    </BrowserRouter>
  );
}

export function AppRoutes() {
  const { pathname, search } = useLocation();
  const myGame = useKeptGame();
  useVisitorCount(pathname);

  // Links to a saved build work on every address. The technologies page opens them.
  if (pathname !== "/tech" && new URLSearchParams(search).has("share")) {
    return <Navigate to={`/tech${search}`} replace />;
  }
  return (
    <MyGameContext value={myGame}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Start />} />
          <Route path="factions/:key?" element={page(<FactionsPage />, "factions", { writesItsHead: true })} />
          <Route path="tech" element={page(<TechnologiesPage />, "tech")} />
          <Route path="units" element={page(<UnitsPage />, "units")} />
          <Route path="heroes" element={page(<HeroesPage />, "heroes")} />
          <Route path="cities" element={page(<CitiesPage />, "cities")} />
          <Route path="codex" element={<Codex />} />
          <Route path="quests/:key?/*" element={<Quests />} />
          <Route path="summary" element={page(<SummaryPage />, "summary")} />
          <Route path="mods" element={page(<ModsPage />, "mods")} />
          <Route path="info" element={page(<InfoPage />, "info")} />
          <Route path="admin/import" element={page(<AdminImportPage />)} />
          <Route path="*" element={<NoSuchPage />} />
        </Route>
      </Routes>
    </MyGameContext>
  );
}

function Start() {
  const [game] = useMyGame();
  return <Navigate to={openingOf(firstSection, game)} replace />;
}

/** What the Codex had, and the list that has it now. */
const listsOfToday = new Map([
  ["diplomatictreaties", "/factions?view=treaties"],
  ["districts", "/cities?view=districts"],
  ["equipment", "/heroes?view=equipment"],
  ["extractors", "/cities?view=resources"],
  ["factions", "/factions"],
  ["heroes", "/heroes"],
  ["improvements", "/cities"],
  ["minorfactions", "/factions?view=minor"],
  ["resources", "/cities?view=resources"],
]);

/** Each of these has a page, not a row in a list. */
const kindsOfFactions = new Map<string, Kind>([
  ["factions", "majorFaction"],
  ["minorfactions", "minorFaction"],
]);

/** Links of the site to what is no longer in the Codex. Those from outside are answered by the server, which knows more old keys. */
function Codex() {
  const params = new URLSearchParams(useLocation().search);
  const category = params.get("category")?.toLowerCase() ?? "";
  const list = listsOfToday.get(category);
  if (!list) return page(<CodexPage />, "codex");
  const entry = params.get("entry");
  const kind = kindsOfFactions.get(category);
  const faction = kind && entry ? addressOf({ kind, key: entry, name: entry }) : undefined;
  return <Navigate to={faction ?? changed(list, { open: entry })} replace />;
}

/** The oldest addresses of a quest are still read by the old page. */
function Quests() {
  const params = new URLSearchParams(useLocation().search);
  const isNew = !params.has("quest");
  return isNew ? page(<QuestsPage />, "quests", { writesItsHead: true }) : page(<OldQuestsPage />, "quests", { key: "oldQuests" });
}

/**
 * @param writesItsHead the page has several addresses, and each of them its own title
 * @param key gives every page its own place for waiting and failing
 */
function page(content: ReactNode, seoKey?: AppRouteSeoKey, { writesItsHead = false, key = seoKey ?? "admin" } = {}) {
  return (
    <Answer key={key} of="page">
      {seoKey && !writesItsHead && <PageSeo {...publicRouteSeo[seoKey]} />}
      {content}
    </Answer>
  );
}

function NoSuchPage() {
  return (
    <main className="page" style={{ padding: "60px var(--pad)" }}>
      <h1>There is no such page</h1>
    </main>
  );
}

declare global {
  interface Window {
    /** Cloudflare Web Analytics, loaded by the HTML. */
    _cf?: { push?: (event: string[]) => void };
  }
}

function useVisitorCount(pathname: string) {
  useEffect(() => {
    window._cf?.push?.(["trackPageView"]);
  }, [pathname]);
}
