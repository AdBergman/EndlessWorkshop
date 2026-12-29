import { lazy, useEffect, useState, type KeyboardEvent } from "react";
import { Navigate, useNavigationType } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, titled } from "@/components/Seo/routeSeo";
import { isKind } from "@/game/kinds";
import { SearchBox } from "@/parts/Toolbar";
import { TakeAlong } from "@/parts/TakeAlong";
import { countPlace } from "@/parts/thenToCount";
import { CodexFrame } from "../CodexFrame";
import { askedFor } from "./asked";
import { listElsewhere, rowOf } from "./contents";
import { Front } from "./Front";
import { Hits } from "./Hits";
import { useHits } from "./useHits";

/** The front and the search do without the details of an opened row. */
const KindList = lazy(async () => ({ default: (await import("./KindList")).KindList }));

/** The way into the Codex: a search over everything, and below it the contents, what the search finds, or the list of a kind. */
export default function ContentsPage() {
  const { params, adjust, filterBy } = useAddress();
  const typed = params.get("q") ?? "";
  const kind = params.get("kind");
  const asked = askedFor(params);
  const { question, list, isTable } = asked;
  const hits = useHits(asked);
  /** The words after which somebody has pressed Enter. Their first hit can still be on its way. */
  const [entered, setEntered] = useState<string>();
  useStartOfList(list?.name);

  const elsewhere = isKind(kind) && listElsewhere(kind);
  if (elsewhere && !typed) return <Navigate to={elsewhere} replace />;
  // Here was once a list of the traits for a faction of one's own.
  if (params.has("own")) return <Navigate to="/factions?view=custom" replace />;

  // Without words the list of the Units is that of their own page. Whoever takes the words away wants other words first.
  const type = (q: string) => {
    setEntered(undefined);
    filterBy({ q, all: null, kind: elsewhere && !q ? null : kind });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) setEntered(question);
  };
  const here = isKind(kind) ? rowOf(kind)?.name : undefined;
  const nav = question || list ? { here, found: question ? { question, answer: hits.answer } : undefined } : undefined;
  const box = (
    <SearchBox
      label={here ? `Search in ${here}` : "Search the Codex"}
      example={here ? `Search in ${here}` : "Search by name or effect"}
      short={here ? `Search in ${here}` : "Name or effect"}
      value={typed}
      onChange={type}
      data-searches-all
    />
  );
  // One frame for all of them, or the box would lose the keyboard with the first letter.
  const frame = { title: here ?? "Codex", nav, box };
  const opensFirst = question !== "" && entered === question;
  return (
    <main className="page" onKeyDown={onKeyDown}>
      <Seo list={here} question={question} />
      <PlaceName value={question ? `“${question}”` : here}>
        {isTable && list ? (
          <KindList key={here} frame={frame} list={list} question={question} hits={hits} opensFirst={opensFirst} />
        ) : (
          <CodexFrame
            {...frame}
            title={question && hits.found ? `${hits.found.all} ${hits.found.all === 1 ? "result" : "results"}` : frame.title}
            // Whoever types on the front is among the results with the first letter.
            widest={frame.title}
            whole={question && <TakeAlong name="found-in-the-codex" table="Found" />}
          >
            {question ? <Hits hits={hits} question={question} list={here} opensFirst={opensFirst} onAll={() => adjust({ all: "1" })} /> : <Front />}
          </CodexFrame>
        )}
      </PlaceName>
    </main>
  );
}

/** Whoever follows a link to another list begins at its top. Whoever types stays in the box, and going back the browser finds the old place. */
function useStartOfList(name: string | undefined) {
  const isNew = useNavigationType() === "PUSH";
  useEffect(() => {
    if (!isNew) return;
    document.documentElement.scrollTop = 0;
    document.getElementById(countPlace.id)?.focus({ preventScroll: true });
    // Opening a row is a step too, and moves nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
}

/** What somebody has searched for is no page for a search engine, and a list is found by its entries. */
function Seo({ list, question }: { list?: string; question: string }) {
  const { codex } = publicRouteSeo;
  const what = question ? `“${question}”` : list;
  return what ? <PageSeo {...codex} title={titled(`${what} · Codex`)} robots="noindex, follow" /> : <PageSeo {...codex} />;
}
