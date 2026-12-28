import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { SearchDialog } from "@/search/SearchDialog";
import { morePages, sectionAt, sections } from "./sections";
import styles from "./Shell.module.css";

/** Header, navigation and footer around every page. */
export function Shell() {
  return (
    <>
      <Header />
      <Outlet />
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

export function Header() {
  const location = useLocation();
  const current = sectionAt(location);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => {
    // The links of a closed menu are hidden, so whoever was on one goes on at its button.
    if (navigation.current?.contains(document.activeElement)) menuButton.current?.focus();
    setMenuOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) closeMenu();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header ref={header} className={`page ${styles.header}`}>
      <Link to="/" className={styles.brand}>
        <svg viewBox="0 0 40 44" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M20 2 38 22 20 42 2 22Z M20 9 31 22 20 35 9 22Z M20 2V42 M2 22H38" />
          <circle cx="20" cy="22" r="5" fill="#101825" />
        </svg>
        Endless Workshop
      </Link>
      <button
        ref={menuButton}
        className={styles.menuButton}
        aria-expanded={menuOpen}
        aria-controls="main-navigation"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        Menu
      </button>
      <nav
        ref={navigation}
        id="main-navigation"
        aria-label="Main navigation"
        className={`${styles.sections} ${menuOpen ? styles.open : ""}`}
        onClick={closeMenu}
      >
        {sections.map((section) => (
          <Link
            key={section.name}
            to={section.address}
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
      <SearchButton />
    </header>
  );
}

const textFields = "input:not([type=checkbox], [type=radio]), select, textarea, [contenteditable]";

function SearchButton() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if ((event.target as Element).closest?.(textFields)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button className={styles.search} aria-label="Search all sections" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon path="M17 17l5 5M10 3a7 7 0 1 0 .01 0" />
        <span>Search</span>
        <kbd>/</kbd>
      </button>
      {open && <SearchDialog onClose={() => setOpen(false)} />}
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
