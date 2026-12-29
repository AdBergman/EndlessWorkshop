import { useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo, { PageIsThere } from "@/components/Seo/PageSeo";
import { viewSeo } from "@/components/Seo/routeSeo";
import type { WordsAnswer } from "@/game/codexTypes";
import { GameText } from "@/game/GameText";
import { useExtraOrFailure } from "@/game/load";
import { Names } from "@/game/Names";
import { Waiting } from "@/game/Waiting";
import { WithoutRow } from "@/game/WithoutRow";
import { textInWords } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { headingId, showGroup } from "@/parts/groupPlace";
import { Opened } from "@/parts/Opened";
import { RowButton } from "@/parts/RowButton";
import { TakeAlong } from "@/parts/TakeAlong";
import { SearchBox } from "@/parts/Toolbar";
import { useMarks } from "@/parts/useMarks";
import { useOpened } from "@/parts/useOpened";
import { useShowsKeys } from "@/parts/useShowsKeys";
import { CodexFrame } from "../CodexFrame";
import { EntryInRow } from "../entry/EntryInRow";
import { allRows, byLetter, findWords, withItsNoun, type WordRow } from "./wordList";
import styles from "./WordsPage.module.css";

const path = "/words";
const nothingYet: WordsAnswer["words"] = [];
const placeOf = (letter: string) => `letter-${letter}`;

/** The dictionary of the game: every word that it explains, with the first sentence of what it says, and under its row the rest. */
export default function WordsPage() {
  const { params, filterBy } = useAddress();
  const answer = useExtraOrFailure<WordsAnswer>(path).answer;
  const words = answer?.words ?? nothingYet;
  const [showsKeys] = useShowsKeys();
  const typed = params.get("q") ?? "";
  const question = typed.trim();
  // A part of a name leads to the word. It is none of its own, so it has no key.
  const letters = useMemo(() => byLetter(allRows(words).filter((row) => !showsKeys || !row.see)), [words, showsKeys]);
  const asked = useMemo(() => withItsNoun(question, words), [question, words]);
  const found = useMemo(() => (asked ? findWords(asked, words) : undefined), [asked, words]);
  const opened = useOpened(answer && words);
  const { shown, gone } = opened;
  const place = useRef<HTMLDivElement>(null);
  useMarks(place, asked);

  const rows = found ?? letters.flatMap((letter) => letter.rows);
  const row = rows.find(({ ref }) => ref && ref.key === shown?.ref.key);
  // Mostly the row has the first sentence, and the rest is worth reading only together with it.
  const saysAll = !shown?.text || (!!row?.says && textInWords(row.says) === textInWords(shown.text));
  const placeName = question ? `“${question}”` : "Words";
  const lookFurther = question && (
    <p className={styles.further}>
      <Link to={contentsAddress({ q: question })}>Look for “{question}” in the whole Codex</Link>
    </p>
  );
  return (
    <main className="page">
      <PageSeo {...viewSeo.words} isThere={false} />
      {answer && <PageIsThere />}
      <PlaceName value={placeName}>
        <CodexFrame
          title="Words"
          nav={{ here: "Words", children: !found && <Letters all={letters.map(({ letter }) => letter)} /> }}
          box={<SearchBox label="Words, and what they mean" value={typed} onChange={(q) => filterBy({ q }, "")} />}
          count={answer && (found ? `${found.length} of ${words.length}` : `${words.length}`)}
          whole={<TakeAlong name="words" table="Words" rows={() => taken(words)} />}
        >
          <div ref={place} className={styles.words}>
            <DataTable
              label="Words"
              columns={columns((key) => opened.open(key))}
              rows={rows}
              groups={found ? undefined : letters.map(({ letter, rows }) => ({ id: placeOf(letter), heading: <h2>{letter}</h2>, rows }))}
              rowKey={(row) => row.ref?.key ?? `part ${row.name}`}
              hasKeys
              openKey={shown?.ref.key}
              opened={
                <Opened kind="Word" opened={opened} inPlaces={2}>
                  {shown && <EntryInRow key={shown.ref.key} thing={shown.ref} list={placeName} above={row && { names: [], saysLines: saysAll }} />}
                  {gone && <WithoutRow key={gone} thing={gone} />}
                </Opened>
              }
              empty={
                answer ? (
                  <>
                    <p>No word matches “{question}”.</p>
                    {lookFurther}
                  </>
                ) : (
                  <Waiting path={path} of="words" />
                )
              }
            />
            {found && found.length > 0 && lookFurther}
          </div>
        </CodexFrame>
      </PlaceName>
    </main>
  );
}

const columns = (onOpen: (key: string) => void): Column<WordRow>[] => [
  {
    id: "name",
    title: "Word",
    wraps: 190,
    cell: ({ name, ref }) => (ref ? <RowButton onClick={() => onOpen(ref.key)}>{name}</RowButton> : <span className="muted">{name}</span>),
  },
  {
    id: "says",
    title: "What it means",
    place: "text",
    wraps: 300,
    cell: ({ says, see }) => (
      <div className={styles.says}>
        {see && (
          <span className="muted">
            see <Names things={see} />
          </span>
        )}
        {says && <GameText text={says} />}
      </div>
    ),
  },
];

/** Every word with the whole text about it, and not only the sentence that stands in the table. */
const taken = (words: WordsAnswer["words"]) => [["Key", "Word", "What it means"], ...words.map(({ ref, text }) => [ref.key, ref.name, text && textInWords(text)])];

/** The way down a long list. */
function Letters({ all }: { all: string[] }) {
  const { addressWith, place } = useAddress();
  const goTo = (letter: string) => {
    // The table goes to a new place of the address by itself.
    if (place === `#${placeOf(letter)}`) showGroup(placeOf(letter));
    document.getElementById(headingId(placeOf(letter)))?.focus({ preventScroll: true });
  };
  return (
    <nav aria-label="Letters" className={styles.letters}>
      {all.map((letter) => (
        <Link key={letter} to={addressWith({ open: null }, `#${placeOf(letter)}`)} onClick={() => goTo(letter)}>
          {letter}
        </Link>
      ))}
    </nav>
  );
}
