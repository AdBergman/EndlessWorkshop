import { lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, type AppRouteSeoKey } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { MyGameContext, useKeptGame, useMyGame } from "@/game/myGame";
import type { Kind } from "@/game/types";
import { addressOf, contentsAddress } from "./addresses";
import { pages } from "./pages";
import { firstSection, openingOf } from "./sections";
import { Arrival, Shell } from "./Shell";
import { changed } from "./useAddress";
import "./theme.css";
import "./written.css";

const FactionsPage = lazy(pages.factions);
const UnitsPage = lazy(pages.units);
const HeroesPage = lazy(pages.heroes);
const TechnologiesPage = lazy(pages.tech);
const CitiesPage = lazy(pages.cities);
const CodexPage = lazy(pages.codex);
const WinningPage = lazy(pages.winning);
const WordsPage = lazy(pages.words);
const EffectsPage = lazy(pages.effects);
const ContentsPage = lazy(pages.contents);
const EntryPage = lazy(pages.entry);
const QuestsPage = lazy(pages.quests);
const ReportPage = lazy(pages.summary);
const OldSummaryPage = lazy(pages.oldSummary);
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
          <Route path="quests/:key?/*" element={page(<QuestsPage />, "quests", { writesItsHead: true })} />
          <Route path="summary" element={<GameReport />} />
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

/** Until the owner has seen both, the old page is still there. No link leads to it. */
function GameReport() {
  const isOld = new URLSearchParams(useLocation().search).get("old") === "1";
  return isOld ? page(<OldSummaryPage />, "summary", { part: "old" }) : page(<ReportPage />, "summary");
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
  ["quests", "/quests"],
  ["resources", "/cities?view=resources"],
]);

/** Each of these has a page, not a row in a list. */
const kindsWithPages = new Map<string, Kind>([
  ["factions", "majorFaction"],
  ["minorfactions", "minorFaction"],
  ["quests", "quest"],
]);

/**
 * Five parts of the new Codex are there already, beside the old page, which keeps all its addresses. Links of the site to what is no
 * longer in it lead to where it is today; those from outside are answered by the server, which knows more old keys.
 */
function Codex() {
  const params = new URLSearchParams(useLocation().search);
  const view = params.get("view");
  if (view === "contents") return page(<ContentsPage />, "codex", { part: "contents", writesItsHead: true });
  if (view === "words") return page(<WordsPage />, "codex", { part: "words", writesItsHead: true });
  if (view === "effects") return page(<EffectsPage />, "codex", { part: "effects", writesItsHead: true });
  if (view === "winning") return page(<WinningPage />, "codex", { part: "winning", writesItsHead: true });
  if (view === "entry" && params.get("entry")) return page(<EntryPage />, "codex", { part: "entry", writesItsHead: true });
  const category = params.get("category")?.toLowerCase() ?? "";
  const list = listsOfToday.get(category);
  if (!list) return page(<CodexPage />, "codex");
  const entry = params.get("entry");
  const kind = kindsWithPages.get(category);
  const itsPage = kind && entry ? addressOf({ kind, key: entry, name: entry }) : undefined;
  return <Navigate to={itsPage ?? changed(list, { open: entry })} replace />;
}

/**
 * @param writesItsHead the page has several addresses, and each of them its own title
 * @param part for a page that shares its address with another one
 */
function page(content: ReactNode, seoKey?: AppRouteSeoKey, { writesItsHead = false, part = "" } = {}) {
  return (
    // The key gives every page its own place for waiting and failing.
    <Answer key={`${seoKey ?? "admin"} ${part}`} of="page">
      {seoKey && !writesItsHead && <PageSeo {...publicRouteSeo[seoKey]} />}
      {content}
      <Arrival />
    </Answer>
  );
}

function NoSuchPage() {
  return (
    <main className="page" style={{ padding: "60px var(--pad)" }}>
      <h1>There is no page here</h1>
      <p>The address may have a slip in it.</p>
      <p>
        <Link to={contentsAddress()}>Open the Codex</Link>
      </p>
      <Arrival />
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
