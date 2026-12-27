import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import FactionChoice from "@/components/Tech/FactionChoice";
import GameDataProvider from "@/context/GameDataProvider";
import { useShareProcessingGate } from "@/context/appOrchestration";
import "./old.css";

// A link and not an @import in old.css: a browser that blocks the address would then not show the page at all.
const fonts = "https://fonts.googleapis.com/css2?family=Audiowide&family=Inter:wght@400;500;600&display=swap";

/** What the pages that are not rebuilt yet still need around them: their colours, their size and shared builds. */
export default function OldPage({ children }: { children: ReactNode }) {
  return (
    <GameDataProvider>
      <OldFrame>{children}</OldFrame>
    </GameDataProvider>
  );
}

function OldFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const waitsForSharedBuild = useShareProcessingGate();
  const [name, hue] = pathname.startsWith("/codex")
    ? ["app app--codex", "neutral"]
    : pathname.startsWith("/quests")
      ? ["app app--quests", "gold"]
      : ["app", "orange"];
  return (
    <div className={name} data-ew-hue={hue}>
      <link rel="stylesheet" href={fonts} />
      {waitsForSharedBuild ? null : (
        <>
          {["/tech", "/units"].includes(pathname) && <FactionChoice />}
          {children}
        </>
      )}
    </div>
  );
}
