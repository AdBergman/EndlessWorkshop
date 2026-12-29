import { Navigate } from "react-router-dom";
import { entryAddress } from "@/app/addresses";
import { usePartInView, usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo, { PageIsThere } from "@/components/Seo/PageSeo";
import { viewSeo } from "@/components/Seo/routeSeo";
import { useExtraOrFailure } from "@/game/load";
import { Waiting } from "@/game/Waiting";
import type { WinningAnswer } from "@/game/winningTypes";
import { PageParts, PagePartsLine } from "@/parts/PageParts";
import { useMedia } from "@/parts/useMedia";
import { CodexFrame } from "./CodexFrame";
import nav from "./CodexNav.module.css";
import { Deeds } from "./Deeds";
import { Difficulties } from "./Difficulties";
import { OtherWays } from "./OtherWays";
import { Paths } from "./Paths";
import { Speeds } from "./Speeds";
import { capital, inWords } from "./winning";
import styles from "./WinningPage.module.css";

const path = "/winning";

/** Every way to win, and what is chosen before a game. */
export default function WinningPage() {
  const winning = useExtraOrFailure<WinningAnswer>(path).answer;
  usePlaceOfAddress(!!winning);
  const { place } = useAddress();
  // Beside the text, and where there is no room for that, in a line above it: these are the chapters of a page that is read.
  const isSmall = useMedia("(max-width: 1000px)");
  const chapters = winning && <Chapters winning={winning} isBeside={!isSmall} />;

  const conditions = winning && [...winning.paths.flatMap(({ conditions }) => conditions.map(({ ref }) => ref.key)), ...winning.otherWays.map(({ key }) => key)];
  const asked = /^#condition-(.+)/.exec(place)?.[1];
  // The game has more conditions than the standard one uses. Those have an entry, which says so.
  if (asked && conditions && !conditions.includes(asked)) return <Navigate to={entryAddress({ key: decodeURIComponent(asked) })} replace />;
  return (
    <main className="page">
      <PageSeo {...viewSeo.winning} isThere={false} />
      {winning && <PageIsThere />}
      <PlaceName value="Winning">
        <CodexFrame title="Winning" nav={{ here: listAt(place), children: !isSmall && chapters }}>
          {winning ? (
            <div className={styles.content}>
              {isSmall && chapters}
              <Paths winning={winning} />
              <OtherWays winning={winning} />
              <Deeds deeds={winning.deeds} />
              <Difficulties difficulties={winning.difficulties} />
              <Speeds winning={winning} />
            </div>
          ) : (
            <Waiting path={path} of="ways to win" />
          )}
        </CodexFrame>
      </PlaceName>
    </main>
  );
}

/** Three rows of the contents lead to this page. */
function listAt(place: string): string {
  if (place.startsWith("#deed")) return "Deeds";
  return place.startsWith("#difficulty") || place.startsWith("#speed") ? "Difficulty and speed" : "Victory paths";
}

function Chapters({ winning: { paths, otherWays, deeds, difficulties, speeds }, isBeside }: { winning: WinningAnswer; isBeside: boolean }) {
  const all = [
    { id: "paths", title: `${capital(inWords(paths.length))} victory paths` },
    { id: "other-ways", title: `${capital(inWords(otherWays.length))} other victories` },
    { id: "deeds", title: "Deeds", count: deeds.length },
    { id: "difficulty", title: "Difficulty", count: difficulties.length },
    { id: "speed", title: "Game speed", count: speeds.length },
  ];
  const here = usePartInView(all.map(({ id }) => id));
  return isBeside ? <PageParts parts={all} here={here} className={`${nav.nav} ${styles.beside}`} /> : <PagePartsLine parts={all} here={here} />;
}
