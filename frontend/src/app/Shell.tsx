import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Link, Outlet, useLocation, useNavigationType, useOutletContext } from "react-router-dom";
import { useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { InfoAnswer } from "@/game/types";
import { isTyping } from "@/parts/isTyping";
import { openRow } from "@/parts/openRow";
import { useIsKept } from "@/parts/useKept";
import { SearchDialog } from "@/search/SearchDialog";
import { MyGame } from "./MyGame";
import { morePages, openingOf, sectionAt, sections } from "./sections";
import { usePlaceOfWindow } from "./usePlaceOfWindow";
import { closePopup, usePopup } from "./usePopup";
import { usePressed } from "./usePressed";
import { useWayBack } from "./useWayBack";
import "./bar.css";
import styles from "./Shell.module.css";

/** Header, navigation and footer around every page. */
export function Shell() {
  const isKept = useIsKept();
  const hasMoved = useStartOfPage();
  const info = useExtra<InfoAnswer>("/info");
  usePlaceOfWindow();
  useWayBack();
  usePressed();
  return (
    <>
      <Header />
      {!isKept && (
        <p role="alert" className={`page ${styles.notKept}`}>
          Your browser could not save your last changes. They are lost when you close or reload this page.
        </p>
      )}
      <Outlet context={hasMoved} />
      <footer className={`page ${styles.footer}`}>
        <nav aria-label="More pages">
          {morePages.map((page) => (
            <Link key={page.name} to={page.address} {...prepareOnApproach(page)}>
              {page.name}
            </Link>
          ))}
        </nav>
        <small>Endless Workshop is a fan project and is not affiliated with Amplitude Games.</small>
        {info && <small>Data of game version {info.gameVersion}</small>}
      </footer>
    </>
  );
}

/** A page begins at its top, also when the one before it was scrolled. Going back, the browser finds the old place by itself. */
function useStartOfPage() {
  const page = useLocation().pathname.split("/")[1];
  const how = useNavigationType();
  const last = useRef(page);
  const hasMoved = useRef(false);
  // Before the page itself goes to a row or a part that the address names.
  useLayoutEffect(() => {
    if (last.current === page) return;
    last.current = page;
    // "/" leads on to the first section, which is still the first page.
    if (how !== "REPLACE") hasMoved.current = true;
    if (how !== "POP") document.documentElement.scrollTop = 0;
  });
  return hasMoved;
}

/** The keyboard goes on at the row that the address has opened, or else at the title: past the bar, and past a list beside the page. */
function goToPage(options?: FocusOptions) {
  const title = document.querySelector("h1");
  if (title) title.tabIndex = -1;
  (openRow()?.querySelector<HTMLElement>("[data-opens]") ?? title)?.focus(options);
}

/**
 * Stands after what a page has, because its code can come later than its address. The link that leads to a page is mostly gone then, or it
 * stands in the bar, and whoever pressed it goes on in the page; going back, useWayBack() finds the link itself. The first page of a window
 * begins as every page does.
 */
export function Arrival() {
  const hasMoved = useOutletContext<RefObject<boolean>>();
  useEffect(() => {
    const focused = document.activeElement;
    if (hasMoved.current && (focused === document.body || focused?.closest(".site-bar"))) goToPage({ preventScroll: true });
  }, [hasMoved]);
  return null;
}

/** The bar over every page: where one is, the search, and what one plays. It scrolls away with the page. */
export function Header() {
  const location = useLocation();
  const current = sectionAt(location);
  const [game] = useMyGame();
  const menu = usePopup();

  return (
    <header className="page site-bar">
      <button className="heard site-skip" onClick={() => goToPage()}>
        Skip to the page
      </button>
      <Link to="/" className="site-brand" aria-label="Endless Workshop">
        <img src="/graphics/cog.svg" alt="" width="28" height="28" />
        <span>Endless Workshop</span>
      </Link>
      <button ref={menu.button} className="site-menu" aria-expanded={menu.isOpen} aria-controls="main-navigation" onClick={menu.toggle}>
        Menu
      </button>
      <nav
        ref={menu.popup}
        id="main-navigation"
        aria-label="Main navigation"
        className={menu.isOpen ? "site-sections open" : "site-sections"}
        onClick={menu.close}
      >
        {sections.map((section) => (
          <Link
            key={section.name}
            to={openingOf(section, game)}
            aria-current={section === current ? "page" : undefined}
            {...prepareOnApproach(section)}
          >
            {section.name}
          </Link>
        ))}
        {morePages.map((page) => (
          <Link key={page.name} to={page.address} className="more" {...prepareOnApproach(page)}>
            {page.name}
          </Link>
        ))}
      </nav>
      <SearchButton />
      <MyGame />
    </header>
  );
}

function SearchButton() {
  const [isOpen, setOpen] = useState(false);
  const open = () => {
    closePopup();
    setOpen(true);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || isTyping(event)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      // The Codex has a box for the same search on its page.
      const box = document.querySelector<HTMLInputElement>("[data-searches-all]");
      if (!box) return open();
      box.focus();
      box.select();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button className="site-search" aria-label="Search all sections" aria-haspopup="dialog" onClick={open}>
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m12.7 12.7 5 5" />
        </svg>
        <span>Search</span>
      </button>
      {isOpen && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}

/** Starts loading a page when a reader is about to open it. A failure shows when the page is opened. */
function prepareOnApproach({ prepare }: { prepare: () => Promise<unknown> }) {
  const start = () => void prepare().catch(() => undefined);
  return { onPointerEnter: start, onFocus: start };
}
