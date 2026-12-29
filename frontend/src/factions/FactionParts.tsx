import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { PlaceLink } from "@/app/PlaceLink";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import type { MajorFactionAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import type { Ref } from "@/game/types";
import { Tabs } from "@/parts/Tabs";
import { small, useMedia } from "@/parts/useMedia";
import { FactionNav } from "./FactionNav";
import { Start } from "./MajorIndex";
import { PartOfPage } from "./Part";
import { partAt, type Part } from "./parts";
import { views } from "./views";
import { inShort, withoutLinks } from "./words";
import entry from "./FactionEntry.module.css";
import styles from "./FactionParts.module.css";

/** Everything on one page, with the list beside it. */
const all: AddressChanges = { all: "1" };
export const inParts: AddressChanges = { all: null };
export const isWhole = (params: URLSearchParams) => params.has("all");

interface FactionPartsProps {
  line: MajorFactionLine;
  factions: Ref[];
  head: ReactNode;
  parts: Part[];
  /** Undefined while its own answer is on the way. */
  faction?: MajorFactionAnswer;
  foot: ReactNode;
}

/** The page of a faction: what it is, and the ways to its parts. The address names the one that is open, "#units", and then that stands here alone. */
export function FactionParts({ line, factions, head, parts, faction, foot }: FactionPartsProps) {
  const { place, addressWith } = useAddress();
  const isSmall = useMedia(small);
  const open = partAt(parts, place.slice(1));
  // Its parts have others in them, and the next faction may not have the same.
  const same = open ? `#${open.id}` : "";
  const isComing = !open && !faction && place !== "";
  return (
    <div className={styles.page}>
      {isSmall ? <FactionNav faction={line.ref} groups={[{ factions }]} parts={[]} open={same} /> : <Others faction={line.ref} factions={factions} place={same} />}
      {head}
      {open && (
        <>
          <div className={styles.parts}>
            <Tabs
              label="Parts of the page"
              isMenuOnPhone
              tabs={[
                { name: "Overview", address: addressWith({}, ""), current: false },
                ...parts
                  .filter(({ isBeside }) => !isBeside)
                  .map(({ id, title }) => ({ name: title, address: addressWith({}, `#${id}`), current: id === open.id || (id === "plays" && open.id === "start") })),
              ]}
            />
            <Link to={addressWith(all)}>Show everything</Link>
          </div>
          <Alone part={open} parts={parts} />
        </>
      )}
      {!open && !isComing && (
        <>
          <Overview line={line} faction={faction} parts={parts} />
          <Link to={addressWith(all)} className={styles.everything}>
            Show everything on one page
          </Link>
        </>
      )}
      {foot}
    </div>
  );
}

/** The other factions, one press away. */
function Others({ faction, factions, place }: { faction: Ref; factions: Ref[]; place: string }) {
  return (
    <nav aria-label="Factions" className={styles.others}>
      <Link to={views.major.address}>All factions</Link>
      {factions.map((one) => (
        <Link key={one.key} to={`${addressOf(one)}${place}`} aria-current={one.key === faction.key ? "page" : undefined}>
          <Emblem faction={one} />
          {one.name}
        </Link>
      ))}
    </nav>
  );
}

/** What a reader has to know first, and a way into each part with what is in it. */
function Overview({ line, faction, parts }: Pick<FactionPartsProps, "line" | "faction" | "parts">) {
  const those = (kind: Ref["kind"]) => line.startsWith.filter((thing) => thing.kind === kind);
  return (
    <>
      <p className={styles.sentence}>
        <GameText text={inShort(line.summary)} />
      </p>
      <div className={styles.ways}>
        <Way id="plays" title="Playstyle">
          <div className={styles.three}>
            {faction?.howItPlays.map(({ title, text }) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>
                  <GameText text={withoutLinks(text)} />
                </p>
              </div>
            ))}
          </div>
        </Way>
        <Way id="start" title="Start">
          <div className={styles.three}>
            <Start name="Hero" things={those("hero")} />
            <Start name="Units" things={those("unit")} />
            <Start name="Technologies" things={those("technology")} />
          </div>
        </Way>
        {parts
          .filter(({ id }) => id !== "plays" && id !== "start")
          .map(({ id, title, count, behind }) => (
            <Way key={id} id={id} title={title} count={count}>
              {behind}
            </Way>
          ))}
      </div>
    </>
  );
}

const Way = ({ id, title, count, children }: { id: string; title: string; count?: number; children: ReactNode }) => (
  <section className={styles.way}>
    <h2>
      <PlaceLink id={id}>{title}</PlaceLink> {count !== undefined && <small>{count}</small>}
    </h2>
    <div>{children}</div>
  </section>
);

/** One part as the whole page has it, with what stands beside it there. Nothing in it is folded for the length of the page. */
function Alone({ part, parts }: { part: Part; parts: Part[] }) {
  const start = parts.find(({ isBeside }) => isBeside);
  const isFirst = part.id === "plays" || part === start;
  return (
    <div className={styles.alone}>
      {part.own && part.own.length > 1 && (
        <nav aria-label={`Parts of ${part.title}`} className={`jumps ${styles.jumps}`}>
          {part.own.map(({ id, title }) => (
            <PlaceLink key={id} id={id}>
              {title}
            </PlaceLink>
          ))}
        </nav>
      )}
      {isFirst && start ? (
        <div className={entry.beside}>
          <PartOfPage part={parts[0]} />
          <PartOfPage part={start} />
        </div>
      ) : (
        <PartOfPage part={{ ...part, isFolded: undefined }} />
      )}
    </div>
  );
}
