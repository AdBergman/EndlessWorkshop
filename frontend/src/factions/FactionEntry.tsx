import { Fragment, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { cutForSearch, titled } from "@/components/Seo/routeSeo";
import { AboutAmounts } from "@/game/AboutAmounts";
import { Answer, Loading } from "@/game/Answer";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { useAnswer } from "@/game/load";
import { ForModders } from "@/game/Opened";
import type { Ref, Text } from "@/game/types";
import { textInWords } from "@/game/words";
import { FactionNav, type FactionNavProps } from "./FactionNav";
import { FoldedPart, PartOfPage } from "./Part";
import type { Part } from "./parts";
import styles from "./FactionEntry.module.css";

/** In the address: every part is open. */
const whole = "all";
const noLinks: LinkTo = () => undefined;

interface FactionEntryProps<Faction> {
  /** What the list of all factions says about it. It is there first. */
  line: { ref: Ref; summary: Text };
  /** Where its own answer comes from. */
  path: string;
  /** The factions of the same kind. */
  groups: FactionNavProps["groups"];
  /** Its name, and what stands around it. */
  head: ReactNode;
  partsOf: (faction: Faction) => Part[];
  /** What the list already knows of these parts. */
  known?: Part[];
  /** What of it says amounts. */
  amountsOf?: (faction: Faction) => ComponentProps<typeof AboutAmounts>["things"];
  /** The links that stay on the page. */
  linksOf?: (faction: Faction) => LinkTo;
  /** A window that can open over the page. In the page, because that gives everything its look. */
  over?: ReactNode;
}

/** Everything about one faction, on one page. What the list says about it stays there when the rest cannot be loaded. */
export function FactionEntry<Faction extends { ref: Ref }>(props: FactionEntryProps<Faction>) {
  const { path, over } = props;
  const { ref, summary } = props.line;
  return (
    <main className={`page ${styles.entry}`}>
      {/* The server writes the same ones into the page that it sends: SitePages.java. */}
      <PageSeo
        title={titled(`${ref.name} · ${ref.kind === "majorFaction" ? "Faction, playstyle and traits" : "Minor faction"}`)}
        description={cutForSearch(textInWords(summary).replace(/\s+/g, " "))}
        path={addressOf(ref)}
      />
      <Answer
        key={path}
        of={ref.name}
        failed={(tryAgain) => (
          <Entry {...props}>
            <p role="alert" className={styles.failed}>
              Everything else about the {ref.name} could not be loaded. <button onClick={tryAgain}>Try again</button>
            </p>
          </Entry>
        )}
      >
        <PlaceName value={ref.name}>
          <LoadedEntry {...props} />
        </PlaceName>
      </Answer>
      {over}
    </main>
  );
}

function LoadedEntry<Faction extends { ref: Ref }>(props: FactionEntryProps<Faction>) {
  const faction = useAnswer<Faction>(props.path);
  usePlaceOfAddress(!!faction);
  return (
    <Entry {...props} faction={faction}>
      <Loading of={props.line.ref.name} />
    </Entry>
  );
}

interface EntryProps<Faction> extends FactionEntryProps<Faction> {
  faction?: Faction;
  /** What stands there without the faction. */
  children: ReactNode;
}

function Entry<Faction extends { ref: Ref }>({ line, groups, head, partsOf, known = [], amountsOf, linksOf, faction, children }: EntryProps<Faction>) {
  const parts = faction ? partsOf(faction) : known;
  const { params, addressWith } = useAddress();
  const isWhole = params.has(whole);
  const isFolded = ({ behind }: Part) => behind !== undefined && !isWhole;
  const firstToFold = parts.find(({ behind }) => behind !== undefined);
  const content = parts.map((part) => (
    <Fragment key={part.id}>
      {part === firstToFold && (
        <p className={styles.all}>
          <Link to={addressWith({ [whole]: isWhole ? null : "1" }, "")} state={{ stays: true }}>
            {isWhole ? "Close the parts" : "Open all parts"}
          </Link>
        </p>
      )}
      {isFolded(part) ? <FoldedPart part={part} /> : <PartOfPage part={part} />}
    </Fragment>
  ));
  // What stands in a part that is closed is not in the list either.
  const inList = parts.map((part) => (isFolded(part) ? { ...part, own: undefined } : part));
  const article = (
    <article>
      {head}
      {content}
      {faction && amountsOf && <AboutAmounts things={amountsOf(faction)} />}
      {faction ? (
        <div className={styles.key}>
          <ForModders thing={faction} />
        </div>
      ) : (
        children
      )}
    </article>
  );
  return (
    <>
      <FactionNav groups={groups} faction={line.ref} parts={inList} search={isWhole ? `?${whole}=1` : ""} />
      {/* It is there from the beginning: the name keeps the keyboard when the rest comes. */}
      <LinkOnThisPage value={(faction && linksOf?.(faction)) ?? noLinks}>{article}</LinkOnThisPage>
    </>
  );
}
