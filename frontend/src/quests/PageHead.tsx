import type { ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { titleId } from "@/app/place";
import { GameText } from "@/game/GameText";
import type { TalkPage } from "@/game/questTypes";
import { phone, useMedia } from "@/parts/useMedia";
import { isBook, type QuestState } from "./addresses";
import { forWhomInWords, isNotAlways, speakerInWords } from "./words";
import styles from "./QuestPage.module.css";

interface PageHeadProps {
  kicker: string;
  name: string;
  /** What the part with the answers is called. Absent as long as there is nothing to switch. */
  answers?: "Objectives" | "Answers";
}

/** The name of a quest or an event, and the switch between its answers and what is said. */
export function PageHead({ kicker, name, answers }: PageHeadProps) {
  const [params] = useSearchParams();
  const { pathname, state } = useLocation();
  const isDialogue = isBook(params);
  return (
    <header className={styles.head}>
      <div>
        <p className="kicker">{kicker}</p>
        <h1 id={titleId} tabIndex={-1}>
          {name}
        </h1>
      </div>
      {answers && (
        <nav aria-label="Parts of the page" className={styles.parts}>
          {/* In a book they are those of the quest that it has come to. */}
          <Link to={pathname} state={withoutReading(state)} replace={!isDialogue} aria-current={isDialogue ? undefined : "page"}>
            {answers}
          </Link>
          <Link to={{ search: "?mode=lore" }} state={isDialogue ? state : withoutReading(state)} replace={isDialogue} aria-current={isDialogue ? "page" : undefined}>
            Dialogue
          </Link>
        </nav>
      )}
    </header>
  );
}

/** What the next page is told: whose address it is, without what was read. */
const withoutReading = (state: QuestState | null) => state && { quest: state.quest, place: state.place };

/** What somebody says when the buttons appear: who has the game open sees that it is this window. */
export const Said = ({ question }: { question: TalkPage[] }) =>
  question.map((page, index) => (
    <blockquote key={index} className={styles.said}>
      “<GameText text={page.text} />” <cite>{[speakerInWords(page), forWhomInWords(page), isNotAlways(page) && "not always said"].filter(Boolean).join(" · ")}</cite>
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
