import { Navigate } from "react-router-dom";
import { entryAddress } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { PlaceLink } from "@/app/PlaceLink";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import { useAnswer } from "@/game/load";
import type { WinningAnswer } from "@/game/winningTypes";
import art from "@/parts/art/codex.webp";
import smallArt from "@/parts/art/codex-small.webp";
import { Banner } from "@/parts/Banner";
import { CodexTabs } from "./CodexTabs";
import { Deeds } from "./Deeds";
import { Difficulties } from "./Difficulties";
import { OtherWays } from "./OtherWays";
import { Paths } from "./Paths";
import { Speeds } from "./Speeds";
import { capital, inWords } from "./winning";
import styles from "./WinningPage.module.css";

/** Every way to win, and what is chosen before a game. */
export default function WinningPage() {
  return (
    <main className="page">
      <PageSeo
        title={`Winning | ${publicRouteSeo.codex.title}`}
        description="Every way to win a game of Endless Legend 2, the deeds, and what difficulty and game speed change."
        path="/codex?view=winning"
      />
      <Banner subject="Codex" title="Winning" art={art} smallArt={smallArt} />
      <CodexTabs current="Winning" />
      <Answer of="ways to win">
        <PlaceName value="Winning">
          <EveryWay />
        </PlaceName>
      </Answer>
    </main>
  );
}

function EveryWay() {
  const winning = useAnswer<WinningAnswer>("/winning");
  usePlaceOfAddress(!!winning);
  const { place } = useAddress();
  if (!winning) return <Loading of="ways to win" />;

  const { paths, otherWays, deeds, difficulties, speeds } = winning;
  const conditions = [...paths.flatMap((path) => path.conditions.map(({ ref }) => ref.key)), ...otherWays.map(({ key }) => key)];
  const asked = /^#condition-(.+)/.exec(place)?.[1];
  // The game has more conditions than the standard one uses. Those have an entry, which says so.
  if (asked && !conditions.includes(asked)) return <Navigate to={entryAddress({ key: decodeURIComponent(asked) })} replace />;

  const parts = [
    { id: "paths", name: `${capital(inWords(paths.length))} paths` },
    { id: "other-ways", name: `${capital(inWords(otherWays.length))} other ways` },
    { id: "deeds", name: "Deeds", count: deeds.length },
    { id: "difficulty", name: "Difficulty", count: difficulties.length },
    { id: "speed", name: "Game speed", count: speeds.length },
  ];
  return (
    <div className={styles.content}>
      <nav aria-label="On this page" className={styles.jumps}>
        {parts.map(({ id, name, count }) => (
          <PlaceLink key={id} id={id}>
            {name} {count && <span className="muted">{count}</span>}
          </PlaceLink>
        ))}
      </nav>
      <Paths winning={winning} />
      <OtherWays winning={winning} />
      <Deeds deeds={deeds} />
      <Difficulties difficulties={difficulties} />
      <Speeds winning={winning} />
    </div>
  );
}
