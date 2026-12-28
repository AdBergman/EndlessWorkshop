import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import "./old.css";

// A link and not an @import in old.css: a browser that blocks the address would then not show the page at all.
const fonts = "https://fonts.googleapis.com/css2?family=Audiowide&family=Inter:wght@400;500;600&display=swap";

/** What the pages that are not rebuilt yet still need around them: their colours and their size. */
export default function OldPage({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [name, hue] = pathname.startsWith("/codex")
    ? ["app app--codex", "neutral"]
    : pathname.startsWith("/quests")
      ? ["app app--quests", "gold"]
      : ["app", "orange"];
  return (
    <div className={name} data-ew-hue={hue}>
      <link rel="stylesheet" href={fonts} />
      {children}
    </div>
  );
}
