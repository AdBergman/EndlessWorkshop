import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePartInView } from "@/app/place";
import { PlaceLink } from "@/app/PlaceLink";
import { FactionDot } from "@/game/FactionDot";
import type { MajorFactionLine } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { SideNav } from "@/parts/SideNav";
import { otherViews } from "./otherViews";
import { withOwn, type Part } from "./parts";
import styles from "./FactionNav.module.css";

interface FactionNavProps {
  faction: Ref;
  factions: MajorFactionLine[];
  /** Empty while the faction is on the way. */
  parts: Part[];
}

/** The other factions and the parts of this one: beside the page, and in a small window as two lists above it. */
export function FactionNav({ faction, factions, parts }: FactionNavProps) {
  const inView = usePartInView(withOwn(parts).map(({ id }) => id));
  // Who has read down to the traits of one faction gets the traits of the next.
  const place = inView && inView !== parts[0].id ? `#${inView}` : "";
  return (
    <SideNav
      lists={[
        {
          id: "factions",
          label: (
            <>
              <FactionDot faction={faction} />
              {faction.name}
            </>
          ),
          content: <Factions faction={faction} factions={factions} place={place} />,
        },
        ...(parts.length > 0
          ? [
              {
                id: "contents",
                label: `On this page: ${withOwn(parts).find(({ id }) => id === inView)?.title}`,
                content: <Contents parts={parts} inView={inView} />,
              },
            ]
          : []),
      ]}
    />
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
