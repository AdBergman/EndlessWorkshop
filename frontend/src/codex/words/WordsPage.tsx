import { useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { contentsAddress, entryAddress } from "@/app/addresses";
import { usePlaceOfAddress } from "@/app/place";
import { PlaceLink } from "@/app/PlaceLink";
import { useAddress } from "@/app/useAddress";
import { PlaceName, useWhereFrom, type StepToThing } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import type { WordsAnswer } from "@/game/codexTypes";
import { GameText } from "@/game/GameText";
import { useAnswer } from "@/game/load";
import type { Ref } from "@/game/types";
import art from "@/parts/art/codex.webp";
import smallArt from "@/parts/art/codex-small.webp";
import { Banner } from "@/parts/Banner";
import { countOf } from "@/parts/countOf";
import { countPlace } from "@/parts/thenToCount";
import { SearchBox } from "@/parts/Toolbar";
import { useMarks } from "@/parts/useMarks";
import { intoNames, walkNames } from "@/parts/walkNames";
import { CodexTabs } from "../CodexTabs";
import { allRows, byLetter, findWords, withItsNoun, type WordRow } from "./wordList";
import styles from "./WordsPage.module.css";

/** The dictionary of the game: every word that it explains, with the first sentence of what it says. */
export default function WordsPage() {
  return (
    <main className="page">
      <PageSeo
        title={`Words | ${publicRouteSeo.codex.title}`}
        description="Every word that Endless Legend 2 explains, from Action Token to Zones of Control, in the game's own sentences."
        path="/codex?view=words"
      />
      <Banner subject="Codex" title="Words" art={art} smallArt={smallArt} />
      <CodexTabs current="Words" />
      <Answer of="words">
        <PlaceName value="Words">
          <Dictionary />
        </PlaceName>
      </Answer>
    </main>
  );
}

function Dictionary() {
  const { params, adjust } = useAddress();
  const words = useAnswer<WordsAnswer>("/words")?.words;
  usePlaceOfAddress(!!words);
  const place = useRef<HTMLDivElement>(null);
  const typed = params.get("q") ?? "";
  const question = typed.trim();
  const letters = useMemo(() => byLetter(allRows(words ?? [])), [words]);
  const asked = useMemo(() => withItsNoun(question, words ?? []), [question, words]);
  const found = useMemo(() => (asked ? findWords(asked, words ?? []) : undefined), [asked, words]);
  useMarks(place, asked);
  if (!words) return <Loading of="words" />;
  return (
    <div className={styles.content} onKeyDown={intoNames}>
      <div className={styles.tools}>
        <SearchBox label="Words, and what they mean" value={typed} onChange={(q) => adjust({ q }, "")} />
        {!found && (
          <nav aria-label="Letters" className={styles.letters}>
            {letters.map(({ letter }) => (
              <PlaceLink key={letter} id={placeOf(letter)}>
                {letter}
              </PlaceLink>
            ))}
          </nav>
        )}
        <p {...countPlace} role="status" className="muted">
          {countOf(found?.length ?? words.length, words.length, "words")}
        </p>
      </div>
      <div ref={place} onKeyDown={walkNames}>
        {found ? (
          <Rows rows={found} />
        ) : (
          letters.map(({ letter, rows }) => (
            <section key={letter} aria-labelledby={placeOf(letter)} className={styles.letter}>
              <h2 id={placeOf(letter)} tabIndex={-1}>
                {letter}
              </h2>
              <Rows rows={rows} />
            </section>
          ))
        )}
      </div>
      {found && (
        <p className={styles.further}>
          {found.length === 0 && `No word matches “${question}”. `}
          <Link to={contentsAddress({ q: question })}>Look for “{question}” in the whole Codex ›</Link>
        </p>
      )}
    </div>
  );
}

const placeOf = (letter: string) => `letter-${letter}`;

const Rows = ({ rows }: { rows: WordRow[] }) => (
  <ul className={styles.rows}>
    {rows.map((row) =>
      row.see ? (
        <li key={`part ${row.name}`} className={styles.part}>
          <span>{row.name}</span>
          <span>
            see{" "}
            {row.see.map((word, index) => (
              <span key={word.key}>
                {index > 0 && ", "}
                <ToEntry word={word} />
              </span>
            ))}
          </span>
        </li>
      ) : (
        <li key={row.ref.key}>
          <strong className={styles.name}>
            <ToEntry word={row.ref} isName />
          </strong>
          {row.says && <GameText text={row.says} />}
        </li>
      ),
    )}
  </ul>
);

/** Without a preview: what it means stands beside it. */
function ToEntry({ word, isName }: { word: Ref; isName?: true }) {
  const from = useWhereFrom();
  return (
    <Link to={entryAddress(word)} state={{ thing: word, from } satisfies StepToThing} data-name={isName}>
      {word.name}
    </Link>
  );
}
