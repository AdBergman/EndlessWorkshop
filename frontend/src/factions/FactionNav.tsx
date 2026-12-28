import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePopup } from "@/app/usePopup";
import { FactionDot } from "@/game/FactionDot";
import type { MajorFactionLine } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { useMedia } from "@/parts/useMedia";
import { otherViews } from "./otherViews";
import { withOwn, type Part } from "./parts";
import { showPlace, usePartInView } from "./place";
import styles from "./FactionNav.module.css";

interface FactionNavProps {
  faction: Ref;
  factions: MajorFactionLine[];
  /** Empty while the faction is on the way. */
  parts: Part[];
}

/** The other factions and the parts of this one: beside the page, and in a small window as two lists above it. */
export function FactionNav({ faction, factions, parts }: FactionNavProps) {
  const isSmall = useMedia("(max-width: 1100px)");
  const inView = usePartInView(withOwn(parts).map(({ id }) => id));
  // Who has read down to the traits of one faction gets the traits of the next.
  const place = inView && inView !== parts[0].id ? `#${inView}` : "";
  const others = <Factions faction={faction} factions={factions} place={place} />;
  const contents = parts.length > 0 && <Contents parts={parts} inView={inView} />;
  if (!isSmall) {
    return (
      <aside className={styles.side}>
        {others}
        {contents}
      </aside>
    );
  }
  return (
    <div className={styles.line}>
      <Popup
        id="factions"
        label={
          <>
            <FactionDot faction={faction} />
            {faction.name}
          </>
        }
      >
        {others}
      </Popup>
      {contents && (
        <Popup id="contents" label={`On this page: ${withOwn(parts).find(({ id }) => id === inView)?.title}`}>
          {contents}
        </Popup>
      )}
    </div>
  );
}

function Factions({ faction, factions, place }: { faction: Ref; factions: MajorFactionLine[]; place: string }) {
  return (
    <nav aria-label="Factions">
      <p className={styles.ways}>
        <Link to="/factions">← All factions</Link>
        {otherViews.map(({ name, address }) => (
          <Link key={name} to={address}>
            {name}
          </Link>
        ))}
      </p>
      <ul>
        {factions.map(({ ref }) => (
          <li key={ref.key}>
            <Link to={`${addressOf(ref)}${place}`} aria-current={ref.key === faction.key ? "page" : undefined}>
              <FactionDot faction={ref} />
              {ref.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Contents({ parts, inView }: { parts: Part[]; inView: string | undefined }) {
  return (
    <nav aria-label="On this page" className={styles.contents}>
      <p className="kicker" aria-hidden="true">
        On this page
      </p>
      <Places parts={parts} inView={inView} />
    </nav>
  );
}

function Places({ parts, inView }: { parts: Part[]; inView: string | undefined }) {
  // The page itself goes to a new place of the address. Only the one that is there already needs a push.
  const { hash } = useLocation();
  return (
    <ul>
      {parts.map(({ id, title, count, own }) => (
        <li key={id}>
          <Link to={{ hash: id }} aria-current={id === inView ? "location" : undefined} onClick={() => hash === `#${id}` && showPlace(id)}>
            {title} {count !== undefined && <span>{count}</span>}
          </Link>
          {own && <Places parts={own} inView={inView} />}
        </li>
      ))}
    </ul>
  );
}

function Popup({ id, label, children }: { id: string; label: ReactNode; children: ReactNode }) {
  const { button, popup, isOpen, close, toggle } = usePopup();
  return (
    <div className={styles.popup}>
      <button ref={button} aria-expanded={isOpen} aria-controls={id} onClick={toggle}>
        <span>{label}</span> <span aria-hidden="true">▾</span>
      </button>
      {/* A press on a link in it closes it. */}
      <section ref={popup} id={id} hidden={!isOpen} onClick={close}>
        {isOpen && children}
      </section>
    </div>
  );
}
