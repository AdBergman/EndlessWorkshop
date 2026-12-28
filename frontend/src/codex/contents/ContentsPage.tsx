import type { KeyboardEvent } from "react";
import { Navigate } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { isKind } from "@/game/kinds";
import { Banner } from "@/parts/Banner";
import { SearchBox } from "@/parts/Toolbar";
import { names } from "@/parts/walkNames";
import art from "@/parts/art/codex.webp";
import smallArt from "@/parts/art/codex-small.webp";
import { CodexTabs } from "../CodexTabs";
import { listOfKind, type CodexList } from "../lists";
import { listElsewhere } from "./contents";
import { Front } from "./Front";
import { Hits } from "./Hits";
import styles from "./ContentsPage.module.css";

/** A letter alone finds nothing, on the server too. */
const fewestLetters = 2;

/** The way into the Codex: a search over everything, and below it the contents, what the search finds, or the list of a kind. */
export default function ContentsPage() {
  const { params, adjust } = useAddress();
  const typed = params.get("q") ?? "";
  const kind = params.get("kind");
  const list = isKind(kind) ? listOfKind(kind) : undefined;
  const question = typed.trim().length < fewestLetters ? "" : typed.trim();

  const elsewhere = isKind(kind) && listElsewhere(kind);
  if (elsewhere && !typed) return <Navigate to={elsewhere} replace />;

  // Without words the list of the Units is that of their own page. Whoever takes the words away wants other words first.
  const type = (q: string) => adjust({ q, all: null, kind: elsewhere && !q ? null : kind });
  return (
    <main className={`page ${styles.page}`}>
      <Seo list={list} question={question} />
      <Banner subject="Encyclopedia" title="Codex" art={art} smallArt={smallArt} />
      <CodexTabs current="Contents" />
      <div className={styles.content} onKeyDown={fromBoxToHits}>
        <SearchBox
          label={list ? `Search in ${list.name}` : "Search the Codex"}
          example={list ? `Search in ${list.name}` : "Any name of the game, or what a thing does"}
          short={list ? `Search in ${list.name}` : "Any name, or what it does"}
          value={typed}
          onChange={type}
          data-searches-all
        />
        {question || list ? (
          <PlaceName value={question ? `“${question}”` : list?.name}>
            <Hits
              question={question}
              list={list}
              isAll={params.has("all")}
              onAll={() => adjust({ all: "1" })}
              isForOwn={params.has("own")}
              onForOwn={() => adjust({ own: params.has("own") ? null : "1" })}
            />
          </PlaceName>
        ) : (
          <Front />
        )}
      </div>
    </main>
  );
}

/** A list has a title of its own. What somebody has searched for is no page for a search engine. */
function Seo({ list, question }: { list?: CodexList; question: string }) {
  const { codex } = publicRouteSeo;
  if (question) return <PageSeo {...codex} title={`“${question}” | ${codex.title}`} robots="noindex, follow" />;
  return list ? <PageSeo {...codex} title={`${list.name} | ${codex.title}`} path={contentsAddress({ kind: list.kinds[0] })} /> : <PageSeo {...codex} />;
}

/** From the box down to the first name. Enter opens it, if it is the answer to what stands in the box. */
function fromBoxToHits(event: KeyboardEvent<HTMLElement>) {
  if (!(event.target instanceof HTMLInputElement) || (event.key !== "ArrowDown" && event.key !== "Enter")) return;
  const first = event.currentTarget.querySelector<HTMLElement>(names);
  if (!first) return;
  event.preventDefault();
  if (event.key === "ArrowDown") first.focus();
  else if (!first.closest("[aria-busy=true]")) first.click();
}
