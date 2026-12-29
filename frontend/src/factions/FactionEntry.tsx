import type { ReactNode } from "react";
import { addressOf } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { PlaceName } from "@/app/whereFrom";
import PageSeo, { PageIsThere } from "@/components/Seo/PageSeo";
import { cutForSearch, titled } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { useAnswer } from "@/game/load";
import type { Ref, Text } from "@/game/types";
import { textInWords } from "@/game/words";
import { ForModders } from "@/parts/Opened";
import { FactionNav, type FactionNavProps } from "./FactionNav";
import { PartOfPage } from "./Part";
import type { Part } from "./parts";
import styles from "./FactionEntry.module.css";

interface FactionEntryProps<Faction extends { ref: Ref }> {
  /** What the list of all factions says about it. It is there first. */
  line: { ref: Ref; summary: Text };
  /** Where its own answer comes from. */
  path: string;
  navigation: Pick<FactionNavProps, "ways" | "groups">;
  /** Its name, and what stands around it. The faction is not there while it is on the way. */
  head: (faction?: Faction) => ReactNode;
  partsOf: (faction: Faction) => Part[];
  /** The links that stay on the page. */
  linksOf?: (faction: Faction) => LinkTo;
}

/** Everything about one faction, on one page. What the list says about it stays there when the rest cannot be loaded. */
export function FactionEntry<Faction extends { ref: Ref }>(props: FactionEntryProps<Faction>) {
  const { path } = props;
  const { ref, summary } = props.line;
  return (
    <main className={`page ${styles.entry}`}>
      {/* The server writes the same ones into the page that it sends: SitePages.java. */}
      <PageSeo
        title={titled(`${ref.name} · ${ref.kind === "majorFaction" ? "Faction, how it plays" : "Minor faction"}`)}
        description={cutForSearch(textInWords(summary).replace(/\s+/g, " "))}
        path={addressOf(ref)}
        isThere={false}
      />
      <Answer
        key={path}
        of={ref.name}
        failed={(tryAgain) => (
          <Entry {...props}>
            <p role="alert">
              Everything else about the {ref.name} could not be loaded. <button onClick={tryAgain}>Try again</button>
            </p>
          </Entry>
        )}
      >
        <PlaceName value={ref.name}>
          <LoadedEntry {...props} />
        </PlaceName>
      </Answer>
    </main>
  );
}

function LoadedEntry<Faction extends { ref: Ref }>(props: FactionEntryProps<Faction>) {
  const faction = useAnswer<Faction>(props.path);
  usePlaceOfAddress(!!faction);
  return (
    <>
      {faction && <PageIsThere />}
      <Entry {...props} faction={faction}>
        <Loading of={props.line.ref.name} />
      </Entry>
    </>
  );
}

interface EntryProps<Faction extends { ref: Ref }> extends FactionEntryProps<Faction> {
  faction?: Faction;
  /** What stands there without the faction. */
  children: ReactNode;
}

function Entry<Faction extends { ref: Ref }>({ line, navigation, head, partsOf, linksOf, faction, children }: EntryProps<Faction>) {
  const parts = faction ? partsOf(faction) : [];
  const content = parts.map((part) => <PartOfPage key={part.id} part={part} />);
  return (
    <>
      <FactionNav {...navigation} faction={line.ref} parts={parts.filter((part) => !part.isEmpty)} />
      <article>
        {head(faction)}
        {faction && linksOf ? <LinkOnThisPage value={linksOf(faction)}>{content}</LinkOnThisPage> : content}
        {faction ? <ForModders thing={faction} /> : children}
      </article>
    </>
  );
}
