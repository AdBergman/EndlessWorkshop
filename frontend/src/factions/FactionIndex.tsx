import { lazy, use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { NotHere } from "@/components/Seo/NotHere";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, viewSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import type { FactionsAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { load } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import art from "@/parts/art/factions.webp";
import smallArt from "@/parts/art/factions-small.webp";
import { Banner } from "@/parts/Banner";
import { Tabs } from "@/parts/Tabs";
import { BigDot } from "./BigDot";
import { MinorIndex } from "./minor/MinorIndex";
import { TreatyIndex } from "./treaties/TreatyIndex";
import { views } from "./views";
import { byDifficulty } from "./words";
import styles from "./FactionIndex.module.css";

/** Loaded when somebody opens its tab. It asks for its data at the same time, so that the one does not wait for the other. */
const CustomIndex = lazy(async () => {
  void load("/custom-faction");
  return { default: (await import("./custom/CustomIndex")).CustomIndex };
});

interface FactionIndexProps {
  /** Why these lists stand here: no faction has the address. */
  notice?: string;
  /** Shows the minor factions, whatever the address says. */
  isMinor?: boolean;
  /** What stands there instead of the factions. */
  children?: ReactNode;
}

/**
 * The lists of the page: the factions that a player can choose, on one screen, those that players meet in villages, the treaties, and what a
 * player can put a faction together from.
 */
export function FactionIndex({ notice, isMinor, children }: FactionIndexProps) {
  const { params } = useAddress();
  const asked = isMinor ? "minor" : params.get("view");
  const view = asked === "minor" || asked === "treaties" || asked === "custom" ? views[asked] : views.major;
  // The tables of the treaties and of the traits go to the row of the address themselves, once they have loaded.
  const row = view === views.treaties || view === views.custom ? params.get("open") : null;
  usePlaceOfAddress(!row, row);
  return (
    <main className="page">
      {/* The server has sent something for the other lists, and for a faction that could not be loaded. */}
      {notice ? <NotHere thing="faction" /> : <PageSeo {...seoOf(asked)} isThere={view === views.major && !children} />}
      <Banner subject="Empires" title="Factions" art={art} smallArt={smallArt} />
      <div className={styles.content}>
        <Tabs
          label="Views of the factions"
          tabs={Object.values(views).map((one) => ({ ...one, current: one === view }))}
        />
        {notice && <p role="alert">{notice}</p>}
        {children ??
          (view === views.minor ? (
            <MinorIndex />
          ) : view === views.treaties ? (
            <TreatyIndex />
          ) : view === views.custom ? (
            <Answer of="traits">
              <CustomIndex />
            </Answer>
          ) : (
            <Answer of="factions">
              <Factions />
            </Answer>
          ))}
      </div>
    </main>
  );
}

function seoOf(view: string | null) {
  if (view === "minor") return viewSeo.minorFactions;
  if (view === "treaties") return viewSeo.treaties;
  return view === "custom" ? viewSeo.customFaction : publicRouteSeo.factions;
}

function Factions() {
  const { major } = use(load<FactionsAnswer>("/factions"));
  const [{ faction }] = useMyGame();
  const mine = major.find(({ ref }) => ref.key === faction?.key);
  return (
    <div className={styles.factions}>
      {mine && (
        <Group title="Your faction" note={mine.difficulty}>
          <Row faction={mine} isMine />
        </Group>
      )}
      {byDifficulty(major.filter((one) => one !== mine)).map(({ difficulty, factions }) => (
        <Group key={difficulty} title={difficulty} note={factions.length}>
          {factions.map((one) => (
            <Row key={one.ref.key} faction={one} />
          ))}
        </Group>
      ))}
    </div>
  );
}

function Group({ title, note, children }: { title: string; note: string | number; children: React.ReactNode }) {
  return (
    <section>
      <h2>
        {title} <span>{note}</span>
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

/** One link as a whole, so the words in it are no links of their own. */
function Row({ faction: { ref, archetype, summary, variantOf }, isMine }: { faction: MajorFactionLine; isMine?: true }) {
  return (
    <li>
      <Link to={addressOf(ref)} className={`${styles.row} ${isMine ? styles.mine : ""}`}>
        <BigDot faction={ref} />
        <span className={styles.name}>
          <strong>{ref.name}</strong>
          <small>{archetype}</small>
          {variantOf && <small>A version of the {variantOf.name}</small>}
        </span>
        <span className={styles.summary}>
          <GameText text={summary.map(({ text, icon }) => ({ text: text?.replaceAll("\n", " "), icon }))} />
        </span>
      </Link>
    </li>
  );
}
