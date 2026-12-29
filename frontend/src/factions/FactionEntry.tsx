import type { ComponentProps, ReactNode } from "react";
import { addressOf } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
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
import { PartOfPage } from "./Part";
import { inLines, type Part } from "./parts";
import styles from "./FactionEntry.module.css";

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
  /** Shows its parts one at a time, in place of all of them on one page with the list beside it. */
  inParts?: (shown: { parts: Part[]; faction?: Faction; foot: ReactNode }) => ReactNode;
  /** What of the address leads to the whole page of another faction as well. */
  search?: string;
  /** What of it says amounts. */
  amountsOf?: (faction: Faction) => ComponentProps<typeof AboutAmounts>["things"];
  /** The links that stay on the page. */
  linksOf?: (faction: Faction) => LinkTo;
  /** A window that can open over the page. In the page, because that gives everything its look. */
  over?: ReactNode;
}

/** Everything about one faction, on one page. What the list says about it stays there when the rest cannot be loaded. */
export function FactionEntry<Faction extends { ref: Ref }>(props: FactionEntryProps<Faction>) {
  const { path, over, inParts } = props;
  const { ref, summary } = props.line;
  return (
    <main className={inParts ? "page" : `page ${styles.entry}`}>
      {/* The server writes the same ones into the page that it sends: SitePages.java. */}
      <PageSeo
        title={titled(`${ref.name} · ${ref.kind === "majorFaction" ? "Faction, playstyle and traits" : "Minor faction"}`)}
        description={cutForSearch(textInWords(summary).replace(/\s+/g, " "))}
        path={addressOf(ref)}
      />
      <Answer
        key={inParts ? path : `${path} whole`}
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

function Entry<Faction extends { ref: Ref }>({ line, groups, head, partsOf, known = [], amountsOf, linksOf, inParts, search, faction, children }: EntryProps<Faction>) {
  const parts = faction ? partsOf(faction) : known;
  const foot = faction ? (
    <div className={styles.key}>
      <ForModders thing={faction} />
    </div>
  ) : (
    children
  );
  const about = faction && amountsOf && <AboutAmounts things={amountsOf(faction)} />;
  if (inParts) {
    const shown = inParts({ parts, faction, foot: <>{about}{foot}</> });
    return faction && linksOf ? <LinkOnThisPage value={linksOf(faction)}>{shown}</LinkOnThisPage> : shown;
  }
  const content = inLines(parts).map(([part, beside]) =>
    beside ? (
      <div key={part.id} className={styles.beside}>
        <PartOfPage part={part} />
        <PartOfPage part={beside} />
      </div>
    ) : (
      <PartOfPage key={part.id} part={part} />
    ),
  );
  return (
    <>
      <FactionNav groups={groups} faction={line.ref} parts={parts} search={search} />
      <article>
        {head}
        {faction && linksOf ? <LinkOnThisPage value={linksOf(faction)}>{content}</LinkOnThisPage> : content}
        {about}
        {foot}
      </article>
    </>
  );
}
