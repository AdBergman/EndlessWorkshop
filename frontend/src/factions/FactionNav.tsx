import { Fragment, useLayoutEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePartInView } from "@/app/place";
import { PlaceLink } from "@/app/PlaceLink";
import { Emblem } from "@/game/Emblem";
import type { Ref } from "@/game/types";
import { showInList } from "@/parts/showInList";
import { SideNav } from "@/parts/SideNav";
import { small, useMedia } from "@/parts/useMedia";
import { withOwn, type Part } from "./parts";
import { views } from "./views";
import styles from "./FactionNav.module.css";

export interface FactionNavProps {
  faction: Ref;
  /** Those of the same kind. */
  groups: { title?: ReactNode; factions: Ref[] }[];
  /** Empty while the faction is on the way. */
  parts: Part[];
  /** The places of those that are closed. */
  closed: string[];
  /** What of the address the next faction keeps. */
  search: string;
}

/** The other factions, and under this one its parts: beside the page. In a small window these are two lists in a line above it. */
export function FactionNav({ faction, groups, parts, closed, search }: FactionNavProps) {
  const isSmall = useMedia(small);
  const inView = usePartInView(withOwn(parts).map(({ id }) => id));
  // Who has read down to the traits of one faction gets the traits of the next. Nobody reads a part that is closed.
  const place = search + (inView && inView !== parts[0].id && !closed.includes(inView) ? `#${inView}` : "");
  const contents = parts.length > 0 && <Contents parts={parts} inView={inView} />;
  const factions = <Factions faction={faction} groups={groups} place={place} contents={!isSmall && contents} />;
  if (!isSmall) return <SideNav lists={[{ id: "factions", label: faction.name, content: factions }]} />;
  return (
    <SideNav
      lists={[
        {
          id: "factions",
          label: (
            <>
              <Emblem faction={faction} />
              {faction.name}
            </>
          ),
          content: factions,
        },
        ...(contents ? [{ id: "contents", label: withOwn(parts).find(({ id }) => id === inView)?.title, content: contents }] : []),
      ]}
    />
  );
}

interface FactionsProps extends Pick<FactionNavProps, "faction" | "groups"> {
  place: string;
  contents: ReactNode;
}

function Factions({ faction, groups, place, contents }: FactionsProps) {
  const { major, ...others } = views;
  const here = faction.kind === "majorFaction" ? major : others.minor;
  return (
    <nav aria-label="Factions" className={styles.nav}>
      <Link to={here.address}>All {here.name.toLowerCase()}</Link>
      {groups.map(({ title, factions }, index) => (
        <Fragment key={index}>
          {title && <h2>{title}</h2>}
          <ul>
            {factions.map((one) => (
              <li key={one.key}>
                <Link to={`${addressOf(one)}${place}`} aria-current={one.key === faction.key ? "page" : undefined}>
                  <span className={styles.emblem}>
                    <Emblem faction={one} />
                  </span>
                  {one.name}
                </Link>
                {one.key === faction.key && contents}
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
      <ul className={styles.others}>
        {Object.values(views)
          .filter((view) => view !== here)
          .map(({ name, address }) => (
            <li key={name}>
              <Link to={address}>{name}</Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}

function Contents({ parts, inView }: { parts: Part[]; inView: string | undefined }) {
  const list = useRef<HTMLElement>(null);
  useLayoutEffect(() => showInList(list.current?.querySelector<HTMLElement>("[aria-current]") ?? null), [inView]);
  return (
    <nav ref={list} aria-label="On this page" className={styles.contents}>
      <Places parts={parts} inView={inView} />
    </nav>
  );
}

const Places = ({ parts, inView }: { parts: Part[]; inView: string | undefined }) => (
  <ul>
    {parts.map(({ id, title, count, own }) => (
      <li key={id}>
        <PlaceLink id={id} aria-current={id === inView ? "location" : undefined}>
          <span>{title}</span> {count !== undefined && <small>{count}</small>}
        </PlaceLink>
        {own && <Places parts={own} inView={inView} />}
      </li>
    ))}
  </ul>
);
