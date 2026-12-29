import { lazy, useLayoutEffect } from "react";
import { useNavigationType } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { NotHere } from "@/components/Seo/NotHere";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, viewSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { load } from "@/game/load";
import { useMedia } from "@/parts/useMedia";
import { OpenComparison } from "./compare/OpenComparison";
import { MajorIndex } from "./MajorIndex";
import { MinorIndex } from "./minor/MinorIndex";
import { narrow, tabsAt, views } from "./views";
import styles from "./FactionIndex.module.css";

/* These two are loaded when somebody opens their tab. They ask for their data at the same time, so that the one does not wait for the other. */
const TreatyIndex = lazy(async () => {
  void load("/treaties");
  return { default: (await import("./treaties/TreatyIndex")).TreatyIndex };
});
const CustomIndex = lazy(async () => {
  void load("/custom-faction");
  return { default: (await import("./custom/CustomIndex")).CustomIndex };
});

interface FactionIndexProps {
  /** Why these lists stand here: no faction has the address. */
  notice?: string;
  /** Shows the minor factions, whatever the address says. */
  isMinor?: boolean;
}

/** The four lists: the factions that a player can choose, those in the villages, the treaties, and what a faction can be put together from. */
export function FactionIndex({ notice, isMinor }: FactionIndexProps) {
  const { params } = useAddress();
  const asked = isMinor ? "minor" : params.get("view");
  const isBack = useNavigationType() === "POP";
  // From the page of a faction it begins at the top. After that a table goes to the row that is open.
  useLayoutEffect(() => {
    if (!isBack) document.documentElement.scrollTop = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it comes
  }, []);
  const view = asked === "minor" || asked === "treaties" || asked === "custom" ? asked : "major";
  const tabs = tabsAt(view, useMedia(narrow));
  return (
    <main className={`page ${styles.lists}`}>
      {/* The server has sent something for the other lists, and for a faction that could not be loaded. */}
      {notice ? <NotHere thing="faction" /> : <PageSeo {...seoOf[view]} isThere={view === "major"} />}
      {notice && (
        <p role="alert" className={styles.notice}>
          {notice}
        </p>
      )}
      {view === "major" && <MajorIndex tabs={tabs} />}
      <OpenComparison />
      {view === "minor" && <MinorIndex tabs={tabs} />}
      {view === "treaties" && (
        <Answer of="treaties" title={views.treaties.name}>
          <TreatyIndex tabs={tabs} />
        </Answer>
      )}
      {view === "custom" && (
        <Answer of="traits" title={views.custom.name}>
          <CustomIndex tabs={tabs} />
        </Answer>
      )}
    </main>
  );
}

const seoOf = {
  major: publicRouteSeo.factions,
  minor: viewSeo.minorFactions,
  treaties: viewSeo.treaties,
  custom: viewSeo.customFaction,
};
