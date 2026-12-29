import { lazy, useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { NotHere } from "@/components/Seo/NotHere";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, type AppRouteSeoKey } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { MyGameContext, useKeptGame, useMyGame } from "@/game/myGame";
import type { Kind } from "@/game/types";
import { InsteadOfPage } from "@/parts/InsteadOfPage";
import { addressOf, contentsAddress, entryAddress } from "./addresses";
import { pages } from "./pages";
import { firstSection, openingOf } from "./sections";
import { Arrival, Shell } from "./Shell";
import { changed } from "./useAddress";
import "./theme.css";
import "./written.css";

const FactionsPage = lazy(pages.factions);
const FactionPage = lazy(pages.faction);
const UnitsPage = lazy(pages.units);
const HeroesPage = lazy(pages.heroes);
const TechnologiesPage = lazy(pages.tech);
const CitiesPage = lazy(pages.cities);
const OldCodexPage = lazy(pages.oldCodex);
const WinningPage = lazy(pages.winning);
const WordsPage = lazy(pages.words);
const EffectsPage = lazy(pages.effects);
const ContentsPage = lazy(pages.contents);
const EntryPage = lazy(pages.entry);
const QuestsPage = lazy(pages.quests);
const ReportPage = lazy(pages.summary);
const OldSummaryPage = lazy(pages.oldSummary);
const ModsPage = lazy(pages.mods);
const OldModsPage = lazy(pages.oldMods);
const InfoPage = lazy(pages.info);
const OldInfoPage = lazy(pages.oldInfo);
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

  // An old link to a saved plan has any address. The page of the technologies says what became of them.
  if (pathname !== "/tech" && new URLSearchParams(search).has("share")) {
    return <Navigate to={`/tech${search}`} replace />;
  }
  return (
    <MyGameContext value={myGame}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Start />} />
          <Route path="factions" element={page(<FactionsPage />, "factions", { writesItsHead: true })} />
          <Route path="factions/:key" element={page(<FactionPage />, "factions", { writesItsHead: true })} />
          <Route path="tech" element={page(<TechnologiesPage />, "tech")} />
          <Route path="units" element={page(<UnitsPage />, "units")} />
          <Route path="heroes" element={page(<HeroesPage />, "heroes")} />
          <Route path="cities" element={page(<CitiesPage />, "cities")} />
          <Route path="codex" element={<Codex />} />
          <Route path="quests/:key?/*" element={page(<QuestsPage />, "quests", { writesItsHead: true })} />
          <Route path="summary" element={<OrOld now={<ReportPage />} old={<OldSummaryPage />} seoKey="summary" />} />
          <Route path="mods" element={<OrOld now={<ModsPage />} old={<OldModsPage />} seoKey="mods" />} />
          <Route path="info" element={<OrOld now={<InfoPage />} old={<OldInfoPage />} seoKey="info" />} />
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

/** Until the owner has seen both, the old page is still there at "?old=1". No link leads to it. */
function OrOld({ now, old, seoKey }: { now: ReactNode; old: ReactNode; seoKey: AppRouteSeoKey }) {
  const isOld = new URLSearchParams(useLocation().search).get("old") === "1";
  return isOld ? page(old, seoKey, { part: "old" }) : page(now, seoKey);
}

/** What the old Codex had, and the list that has it now. */
const listsOfToday = new Map([
  ["abilities", "/codex?view=effects&kind=ability"],
  ["actions", contentsAddress({ kind: "action" })],
  ["counciloreffects", contentsAddress({ kind: "councilorEffect" })],
  ["councilors", contentsAddress({ kind: "notable" })],
  ["deeds", "/codex?view=winning#deeds"],
  ["diplomatictreaties", "/factions?view=treaties"],
  ["districts", "/cities?view=districts"],
  ["equipment", "/heroes?view=equipment"],
  ["extractors", "/cities?view=resources"],
  ["factions", "/factions"],
  ["heroes", "/heroes"],
  ["improvements", "/cities"],
  ["minorfactions", "/factions?view=minor"],
  ["naturalwonders", contentsAddress({ kind: "pointOfInterest" })],
  ["partnereffects", contentsAddress({ kind: "partnerEffect" })],
  ["populations", contentsAddress({ kind: "population" })],
  ["quests", "/quests"],
  ["resources", "/cities?view=resources"],
  ["statuses", "/codex?view=effects&kind=status"],
  ["tech", "/tech"],
  ["traits", contentsAddress({ kind: "trait" })],
  ["units", "/units"],
  ["victoryconditions", "/codex?view=winning"],
  ["victorypaths", "/codex?view=winning"],
]);

/** Each of these has a page, not a row in a list. */
const kindsWithPages = new Map<string, Kind>([
  ["factions", "majorFaction"],
  ["minorfactions", "minorFaction"],
  ["quests", "quest"],
]);

/** Where an address of the old Codex leads. The server answers those from outside, because it knows more old keys. */
function ofToday(category: string, entry: string | null): string {
  const list = listsOfToday.get(category) ?? contentsAddress();
  if (!entry) return list;
  const kind = kindsWithPages.get(category);
  if (kind) return addressOf({ kind, key: entry, name: entry });
  return list.startsWith("/codex") ? entryAddress({ key: entry }) : changed(list, { open: entry });
}

/** The parts of the Codex. Until the owner has seen both, the old page is still there at "/codex?old=1", and no link leads to it. */
function Codex() {
  const params = new URLSearchParams(useLocation().search);
  const [view, entry, category = ""] = [params.get("view"), params.get("entry"), params.get("category")?.toLowerCase()];
  // The links in the old page do not say that they are of the old page.
  const [wasOld, setOld] = useState(false);
  const isOld = params.get("old") === "1" || (wasOld && !view && !!(category || entry));
  if (isOld !== wasOld) setOld(isOld);

  if (isOld) return page(<OldCodexPage />, "codex");
  if (view === "words") return page(<WordsPage />, "codex", { part: "words", writesItsHead: true });
  if (view === "effects") return page(<EffectsPage />, "codex", { part: "effects", writesItsHead: true });
  if (view === "winning") return page(<WinningPage />, "codex", { part: "winning", writesItsHead: true });
  if (view === "entry" && entry) return page(<EntryPage />, "codex", { part: "entry", writesItsHead: true });
  if (category || entry) return <Navigate to={ofToday(category, entry)} replace />;
  return page(<ContentsPage />, "codex", { part: "contents", writesItsHead: true });
}

/**
 * @param writesItsHead the page has several addresses, and each of them its own title
 * @param part for a page that shares its address with another one
 */
function page(content: ReactNode, seoKey?: AppRouteSeoKey, { writesItsHead = false, part = "" } = {}) {
  return (
    // The key gives every page its own place for waiting and failing.
    <Answer key={`${seoKey ?? "admin"} ${part}`} of="page" isWholePage>
      {seoKey && !writesItsHead && <PageSeo {...publicRouteSeo[seoKey]} />}
      {content}
      <Arrival />
    </Answer>
  );
}

function NoSuchPage() {
  return (
    <InsteadOfPage title="Page not found">
      <NotHere />
      <p>Check the address, or search.</p>
      <Link to={contentsAddress()} className="main-action">
        Open the Codex
      </Link>
      <Arrival />
    </InsteadOfPage>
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
