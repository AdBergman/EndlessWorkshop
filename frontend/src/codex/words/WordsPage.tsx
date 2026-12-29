import { useMemo, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { usePopup } from "@/app/usePopup";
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
import { countOf } from "@/parts/countOf";
import { DataTable, type Column } from "@/parts/DataTable";
import { headingId, showGroup } from "@/parts/groupPlace";
import { Opened } from "@/parts/Opened";
import { RowButton } from "@/parts/RowButton";
import { TakeAlong } from "@/parts/TakeAlong";
import { SearchBox } from "@/parts/Toolbar";
import { useLater } from "@/parts/useLater";
import { useMarks } from "@/parts/useMarks";
import { useMedia } from "@/parts/useMedia";
import { useOpened } from "@/parts/useOpened";
import { useShowsKeys } from "@/parts/useShowsKeys";
import { CodexFrame } from "../CodexFrame";
import { useEntryLink } from "../entry/useEntryLink";
import { allRows, byLetter, findWords, withItsNoun, type WordRow } from "./wordList";
import styles from "./WordsPage.module.css";

const path = "/words";
// What an open row says: most readers look at the list first.
const loadDetails = () => import("../entry/EntryInRow");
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
  const Details = useLater(loadDetails, answer !== undefined)?.EntryInRow;
  // There the letters are not beside the list.
  const isSmall = useMedia("(max-width: 1000px)");
  const place = useRef<HTMLDivElement>(null);
  useMarks(place, asked);

  const rows = found ?? letters.flatMap((letter) => letter.rows);
  const row = rows.find(({ ref }) => ref && ref.key === shown?.ref.key);
  const placeName = question ? `“${question}”` : "Words";
  const linkTo = useEntryLink(placeName);
  const allLetters = <Letters all={letters.map(({ letter }) => letter)} />;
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
          title={answer ? countOf(found?.length ?? words.length, words.length, "words") : "Words"}
          widest={`${words.length} of ${words.length} words`}
          nav={{ here: "Words", children: !found && allLetters }}
          box={<SearchBox label="Search by word or meaning" value={typed} onChange={(q) => filterBy({ q }, "")} />}
          whole={<TakeAlong name="words" table="Words" rows={() => taken(words)} />}
        >
          <div ref={place} className={styles.words}>
            <DataTable
              label="Words"
              columns={columns((key) => opened.open(key), linkTo)}
              rows={rows}
              groups={
                found
                  ? undefined
                  : letters.map(({ letter, rows }) => ({
                      id: placeOf(letter),
                      heading: isSmall ? <LetterToAll letter={letter}>{allLetters}</LetterToAll> : <h2>{letter}</h2>,
                      rows,
                    }))
              }
              rowKey={(row) => row.ref?.key ?? `part ${row.name}`}
              hasKeys
              openKey={shown?.ref.key}
              opened={
                Details && (
                  <Opened kind="Word" opened={opened} inPlaces={2}>
                    {shown && <Details key={shown.ref.key} thing={shown.ref} list={placeName} above={row && { names: [], rest: row.see ? undefined : row.rest }} />}
                    {gone && <WithoutRow key={gone} thing={gone} />}
                  </Opened>
                )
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

const columns = (onOpen: (key: string) => void, linkTo: ReturnType<typeof useEntryLink>): Column<WordRow>[] => [
  {
    id: "name",
    title: "Word",
    wraps: 190,
    cell: (row) =>
      row.see ? (
        <span className="muted">{row.name}</span>
      ) : row.saysAll ? (
        <Link data-opens {...linkTo(row.ref)}>
          {row.name}
        </Link>
      ) : (
        <RowButton onClick={() => onOpen(row.ref.key)}>{row.name}</RowButton>
      ),
  },
  {
    id: "says",
    title: "Meaning",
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
const taken = (words: WordsAnswer["words"]) => [["Key", "Word", "Meaning"], ...words.map(({ ref, text }) => [ref.key, ref.name, text && textInWords(text)])];

/** In a small window the letter that stays in view leads to all others. */
function LetterToAll({ letter, children }: { letter: string; children: ReactNode }) {
  const { button, popup, isOpen, close, toggle } = usePopup();
  const id = `all-${placeOf(letter)}`;
  return (
    <>
      <h2>
        <button ref={button} className={styles.letter} aria-expanded={isOpen} aria-controls={id} onClick={toggle}>
          {letter} <span aria-hidden="true">▾</span>
        </button>
      </h2>
      <section ref={popup} id={id} hidden={!isOpen} className={styles.all} onClick={close}>
        {isOpen && children}
      </section>
    </>
  );
}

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
