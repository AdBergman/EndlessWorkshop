import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { addressOf, contentsAddress, entryAddress, isInCodex } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { PlaceName, type StepToThing } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import type { ThingAnswer } from "@/game/codexTypes";
import { LinkOnThisPage } from "@/game/LinkOnThisPage";
import { useAnswer } from "@/game/load";
import type { Ref } from "@/game/types";
import { listOfKind, listWith, type CodexList } from "../lists";
import { Entry } from "./Entry";
import { EntryLink } from "./EntryLink";
import { EntryNav } from "./EntryNav";
import { EntrySeo } from "./EntrySeo";
import { Head } from "./Head";
import styles from "./EntryPage.module.css";

/** Everything that the game says about one thing, and what the site knows about who has it and what brings it. */
export default function EntryPage() {
  const { params, stepState } = useAddress();
  const key = params.get("entry") ?? "";
  // What the link that was followed knows already. Links from elsewhere say nothing.
  const { thing, from } = (stepState ?? {}) as Partial<StepToThing>;
  const known = thing?.key === key ? thing : undefined;
  // It stays while the next entry of the list is on the way.
  const [list, setList] = useState<CodexList>();
  const path = `/things/${encodeURIComponent(key)}`;
  const nameOnly = known && <Head thing={{ ref: known }} />;
  return (
    <main className={`page ${styles.page}`}>
      <EntryNav here={key} list={list ?? listBefore(known)} from={from} />
      <article>
        <Answer
          key={path}
          of="entry"
          failed={(tryAgain, { status }) =>
            status === 404 ? (
              <Unknown />
            ) : (
              <>
                {nameOnly}
                <p role="alert" className={styles.failed}>
                  This could not be loaded. <button onClick={tryAgain}>Try again</button>
                </p>
              </>
            )
          }
        >
          <LoadedEntry path={path} place={key} onList={setList}>
            {nameOnly}
          </LoadedEntry>
        </Answer>
      </article>
    </main>
  );
}

/** Of an ability and a status the kind alone does not say in which list it stands. */
const listBefore = (known: Ref | undefined) =>
  known && known.kind !== "ability" && known.kind !== "status" ? listOfKind(known.kind) : undefined;

interface LoadedEntryProps {
  path: string;
  place: string;
  onList: (list: CodexList | undefined) => void;
  /** What stands there until it has come. */
  children: ReactNode;
}

function LoadedEntry({ path, place, onList, children }: LoadedEntryProps) {
  const thing = useAnswer<ThingAnswer>(path);
  usePlaceOfAddress(!!thing, place);
  useEffect(() => {
    if (thing) onList(listWith(thing));
  }, [thing, onList]);
  if (!thing) {
    return (
      <>
        {children}
        <Loading of="entry" />
      </>
    );
  }
  const opens = opensElsewhere(thing);
  if (opens) return <Navigate to={opens} replace />;
  return (
    <PlaceName value={thing.ref.name}>
      <EntrySeo thing={thing} />
      <LinkOnThisPage value={linkInEntry}>
        <Entry thing={thing} />
      </LinkOnThisPage>
    </PlaceName>
  );
}

/** An old key opens what took its place, and a Unit its own page. */
function opensElsewhere({ ref, page, notInTheStandardGame }: ThingAnswer): string | undefined {
  if (page) return isInCodex(page.kind) ? entryAddress(page) : addressOf(page);
  // Winning sends the ways to win here that the standard game does not have.
  return isInCodex(ref.kind) || notInTheStandardGame ? undefined : addressOf(ref);
}

/** From entry to entry one stays in the new Codex. Everywhere else these links still lead to the old one. */
const linkInEntry = (thing: Ref, words: ReactNode) => (isInCodex(thing.kind) ? <EntryLink thing={thing}>{words}</EntryLink> : undefined);

function Unknown() {
  return (
    <div className={styles.unknown}>
      <PageSeo {...publicRouteSeo.codex} robots="noindex, follow" />
      <h1>No such entry</h1>
      <p role="alert">This is not in the game any more, or has another name.</p>
      <p>
        <Link to={contentsAddress()}>The Codex</Link>
      </p>
    </div>
  );
}
