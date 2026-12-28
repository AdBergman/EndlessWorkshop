import { lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, type AppRouteSeoKey } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { MyGameContext, useKeptGame, useMyGame } from "@/game/myGame";
import { pages } from "./pages";
import { firstSection, openingOf } from "./sections";
import { Shell } from "./Shell";
import { changed } from "./useAddress";
import "./theme.css";

const UnitsPage = lazy(pages.units);
const HeroesPage = lazy(pages.heroes);
const TechnologiesPage = lazy(pages.tech);
const CitiesPage = lazy(pages.cities);
const OldTechPage = lazy(pages.oldTech);
const CodexPage = lazy(pages.codex);
const QuestsPage = lazy(pages.quests);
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
          <Route path="tech" element={<Technologies />} />
          <Route path="units" element={page(<UnitsPage />, "units")} />
          <Route path="heroes" element={page(<HeroesPage />, "heroes")} />
          <Route path="cities" element={page(<CitiesPage />, "cities")} />
          <Route path="codex" element={<Codex />} />
          <Route path="quests/*" element={page(<QuestsPage />, "quests")} />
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

/** The old page still opens saved builds, old links to a technology and the order of a game report. */
function Technologies() {
  const { search, state } = useLocation();
  const params = new URLSearchParams(search);
  const isOld =
    params.has("share") ||
    params.has("tech") ||
    params.get("view") === "old" ||
    (state as { source?: string } | null)?.source === "gamesummary";
  return isOld ? page(<OldTechPage />, "tech", "oldTech") : page(<TechnologiesPage />, "tech");
}

/** What the Codex had of a City, and the list that has it now. */
const listsOfCities = new Map([
  ["districts", "districts"],
  ["extractors", "resources"],
  ["improvements", null],
  ["resources", "resources"],
]);

/** Links of the site to what is no longer in the Codex. Those from outside are answered by the server, which knows more old keys. */
function Codex() {
  const params = new URLSearchParams(useLocation().search);
  const list = listsOfCities.get(params.get("category")?.toLowerCase() ?? "");
  if (list === undefined) return page(<CodexPage />, "codex");
  return <Navigate to={changed("/cities", { view: list, open: params.get("entry") })} replace />;
}

function page(content: ReactNode, seoKey?: AppRouteSeoKey, key: string | undefined = seoKey) {
  return (
    // The key gives every page its own place for waiting and failing.
    <Answer key={key ?? "admin"} of="page">
      {seoKey && <PageSeo {...publicRouteSeo[seoKey]} />}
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
