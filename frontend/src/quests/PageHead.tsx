import type { ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { titleId } from "@/app/place";
import { GameText } from "@/game/GameText";
import type { TalkPage } from "@/game/questTypes";
import tabs from "@/parts/Tabs.module.css";
import { phone, useMedia } from "@/parts/useMedia";
import { isBook, type QuestState } from "./addresses";
import { overPage } from "./listState";
import { ListButton } from "./QuestList";
import { forWhomInWords, isNotAlways, speakerInWords } from "./words";
import styles from "./PageHead.module.css";

interface PageHeadProps {
  name: string;
  /** Where it stands: whose it is, its chapter. Without a value a fact is left out. */
  facts: ReactNode[];
  /** Stays in view in a small window, in the place of the buttons. */
  line?: ReactNode;
  /** The buttons of the page. In a small window the one for the contents stands before them. */
  children?: ReactNode;
}

/** The title of a page for reading. */
export function PageHead({ name, facts, line, children }: PageHeadProps) {
  const isSmall = useMedia(overPage);
  return (
    <header className={styles.head}>
      <h1 id={titleId} tabIndex={-1}>
        {name}
      </h1>
      <p className={styles.facts}>{facts.map((fact, index) => fact && <span key={index}>{fact}</span>)}</p>
      {line || (
        <div className={styles.buttons}>
          {isSmall && <ListButton />}
          {children}
        </div>
      )}
    </header>
  );
}

/** The switch between what an answer brings and what is said. `answers`: what the first part is called. */
export function Parts({ answers }: { answers: "Objectives" | "Choices" }) {
  const [params] = useSearchParams();
  const { pathname, state } = useLocation();
  const isDialogue = isBook(params);
  return (
    <nav aria-label="Parts of the page" className={tabs.tabs}>
      {/* In a book they are those of the quest that it has come to. */}
      <Link to={pathname} state={withoutReading(state)} replace={!isDialogue} aria-current={isDialogue ? undefined : "page"}>
        {answers}
      </Link>
      <Link
        to={{ search: "?mode=lore" }}
        state={isDialogue ? state : withoutReading(state)}
        replace={isDialogue}
        aria-current={isDialogue ? "page" : undefined}
      >
        Dialogue
      </Link>
    </nav>
  );
}

/** What the next page is told: whose address it is, without what was read. */
const withoutReading = (state: QuestState | null) => state && { quest: state.quest, place: state.place };

/** What somebody says when the buttons appear: who has the game open sees that it is this window. */
export const Said = ({ question }: { question: TalkPage[] }) =>
  question.map((page, index) => (
    <blockquote key={index} className={styles.said}>
      <cite>{speakerInWords(page) ?? "Narrator"}</cite> <GameText text={page.text} />{" "}
      <span className={styles.when}>{[forWhomInWords(page), isNotAlways(page) && "not always said"].filter(Boolean).join(", ")}</span>
    </blockquote>
  ));

/** The answers, and above them what is said. On a phone they go first: somebody with two buttons in front of him came for them. */
export function AnswersFirst({ said, children }: { said: ReactNode; children: ReactNode }) {
  const isPhone = useMedia(phone);
  return (
    <>
      {!isPhone && said}
      {children}
      {isPhone && said}
    </>
  );
}
