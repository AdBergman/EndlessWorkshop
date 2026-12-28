import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePartInView } from "@/app/place";
import { usePopup } from "@/app/usePopup";
import { FactionDot } from "@/game/FactionDot";
import type { Ref } from "@/game/types";
import { useMedia } from "@/parts/useMedia";
import { withOwn, type Part } from "./parts";
import { PlaceLink } from "@/app/PlaceLink";
import styles from "./FactionNav.module.css";

export interface FactionNavProps {
  faction: Ref;
  /** To the lists of all factions. */
  ways: { name: string; address: string }[];
  /** Those of the same kind. */
  groups: { title?: ReactNode; factions: Ref[] }[];
  /** Empty while the faction is on the way. */
  parts: Part[];
}

/** The other factions and the parts of this one: beside the page, and in a small window as two lists above it. */
export function FactionNav({ faction, ways, groups, parts }: FactionNavProps) {
  const isSmall = useMedia("(max-width: 1100px)");
  const inView = usePartInView(withOwn(parts).map(({ id }) => id));
  // Who has read down to the traits of one faction gets the traits of the next.
  const place = inView && inView !== parts[0].id ? `#${inView}` : "";
  const others = <Factions faction={faction} ways={ways} groups={groups} place={place} />;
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
            <Dot faction={faction} />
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

function Factions({ faction, ways, groups, place }: Omit<FactionNavProps, "parts"> & { place: string }) {
  return (
    <nav aria-label="Factions">
      <p className={styles.ways}>
        {ways.map(({ name, address }) => (
          <Link key={name} to={address}>
            {name}
          </Link>
        ))}
      </p>
      {groups.map(({ title, factions }, index) => (
        <Fragment key={index}>
          {title && <p className={`kicker ${styles.group}`}>{title}</p>}
          <ul>
            {factions.map((one) => (
              <li key={one.key}>
                <Link to={`${addressOf(one)}${place}`} aria-current={one.key === faction.key ? "page" : undefined}>
                  <Dot faction={one} />
                  {one.name}
                </Link>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}

/** Only the factions that a player can choose have a color of their own. */
const Dot = ({ faction }: { faction: Ref }) => faction.kind === "majorFaction" && <FactionDot faction={faction} />;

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
  return (
    <ul>
      {parts.map(({ id, title, count, own }) => (
        <li key={id}>
          <PlaceLink id={id} aria-current={id === inView ? "location" : undefined}>
            {title} {count !== undefined && <span>{count}</span>}
          </PlaceLink>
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
