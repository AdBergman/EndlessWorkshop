import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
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
import { otherViews } from "./otherViews";
import { usePlaceOfAddress } from "./place";
import { byDifficulty } from "./words";
import styles from "./FactionIndex.module.css";

interface FactionIndexProps {
  notice?: string;
  /** What stands there instead of the factions. */
  children?: ReactNode;
}

/** All factions that a player can choose, on one screen. */
export function FactionIndex({ notice, children }: FactionIndexProps) {
  usePlaceOfAddress(true);
  return (
    <main className="page">
      <PageSeo {...publicRouteSeo.factions} />
      <Banner subject="Empires" title="Factions" art={art} smallArt={smallArt} low />
      <div className={styles.content}>
        <Tabs
          label="Views of the factions"
          tabs={[{ name: "Major factions", address: "/factions", current: true }, ...otherViews.map((view) => ({ ...view, current: false }))]}
        />
        {notice && <p role="alert">{notice}</p>}
        {children ?? (
          <Answer of="factions">
            <Factions />
          </Answer>
        )}
      </div>
    </main>
  );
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
      <Link to={addressOf(ref) ?? ""} className={`${styles.row} ${isMine ? styles.mine : ""}`}>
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
