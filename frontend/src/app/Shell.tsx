import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Link, Outlet, useLocation, useNavigationType, useOutletContext } from "react-router-dom";
import { useMyGame } from "@/game/myGame";
import { isTyping } from "@/parts/isTyping";
import { useIsKept } from "@/parts/useKept";
import { SearchDialog } from "@/search/SearchDialog";
import { MyGame } from "./MyGame";
import { morePages, openingOf, sectionAt, sections } from "./sections";
import { usePlaceOfWindow } from "./usePlaceOfWindow";
import { closePopup, usePopup } from "./usePopup";
import { useWayBack } from "./useWayBack";
import styles from "./Shell.module.css";

/** Header, navigation and footer around every page. */
export function Shell() {
  const isKept = useIsKept();
  const hasMoved = useStartOfPage();
  usePlaceOfWindow();
  useWayBack();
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

/**
 * Stands after what a page has, because its code can come later than its address. The link that leads to a page is mostly gone then, and
 * whoever pressed it goes on at the title; going back, useWayBack() finds the link itself. The first page of a window begins as every page does.
 */
export function Arrival() {
  const hasMoved = useOutletContext<RefObject<boolean>>();
  useEffect(() => {
    const title = document.querySelector("h1");
    if (!hasMoved.current || !title || document.activeElement !== document.body) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }, [hasMoved]);
  return null;
}

export function Header() {
  const location = useLocation();
  const current = sectionAt(location);
  const [game] = useMyGame();
  const menu = usePopup();

  return (
    <header className={`page ${styles.header} ${game.faction || game.era ? styles.withGame : ""}`}>
      <Link to="/" className={styles.brand} aria-label="Endless Workshop">
        <svg viewBox="0 0 40 44" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M20 2 38 22 20 42 2 22Z M20 9 31 22 20 35 9 22Z M20 2V42 M2 22H38" />
          <circle cx="20" cy="22" r="5" fill="#101825" />
        </svg>
        <span>Endless Workshop</span>
      </Link>
      <button
        ref={menu.button}
        className={styles.menuButton}
        aria-expanded={menu.isOpen}
        aria-controls="main-navigation"
        onClick={menu.toggle}
      >
        Menu
      </button>
      <nav
        ref={menu.popup}
        id="main-navigation"
        aria-label="Main navigation"
        className={`${styles.sections} ${menu.isOpen ? styles.open : ""}`}
        onClick={menu.close}
      >
        {sections.map((section) => (
          <Link
            key={section.name}
            to={openingOf(section, game)}
            // The old Codex starts afresh when this differs from the last time.
            state={{ codexResetNonce: location.key }}
            aria-current={section === current ? "page" : undefined}
            {...prepareOnApproach(section)}
          >
            <Icon path={section.icon} />
            {section.name}
          </Link>
        ))}
        {morePages.map((page) => (
          <Link key={page.name} to={page.address} className={styles.more} {...prepareOnApproach(page)}>
            {page.name}
          </Link>
        ))}
      </nav>
      <MyGame />
      <SearchButton />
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
      <button className={styles.search} aria-label="Search all sections" aria-haspopup="dialog" onClick={open}>
        <Icon path="M17 17l5 5M10 3a7 7 0 1 0 .01 0" />
        <span>Search</span>
        <kbd>/</kbd>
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

function Icon({ path }: { path: string }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
