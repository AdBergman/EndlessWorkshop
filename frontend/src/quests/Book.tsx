import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Answer, Loading } from "@/game/Answer";
import { GameText } from "@/game/GameText";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { QuestAnswer, QuestStop, Talk, TalkPage } from "@/game/questTypes";
import { textInWords } from "@/game/words";
import { Choice, Toolbar } from "@/parts/Toolbar";
import { bookAddress, type QuestState } from "./addresses";
import { isSameSpeaker, linesOf, nextOf, readersOf, usualReader, versionsOf, type Line, type Reading, type Version } from "./reading";
import { ChapterMark } from "./ChapterMark";
import { partId } from "./partInBook";
import { QuestSeo } from "./QuestSeo";
import { Objective } from "./Row";
import { otherTasksInWords } from "./tasks";
import { forWhomInWords, inSentence, placeInWords, speakerInWords, stopInWords } from "./words";
import styles from "./Book.module.css";

interface BookProps {
  /** The quest that it begins with. */
  from: QuestStop;
  reading: Reading;
}

/** What is said in a quest and in all that follow it. It stops where the player answers, and goes on below the answer. */
export const Book = ({ from, reading }: BookProps) => (
  <div className={styles.book}>
    <Part stop={from} reading={reading} read={[]} ruledOut={[]} />
  </div>
);

interface PartProps {
  stop: QuestStop;
  reading: Reading;
  /** The parts before it. */
  read: QuestAnswer[];
  /** What does not hold in the case that the pages before have told. */
  ruledOut: string[];
}

function Part({ stop, reading, read, ruledOut }: PartProps) {
  const quest = useAnswer<QuestAnswer>(`/quests/${encodeURIComponent(stop.quest.key)}`);
  return quest ? <LoadedPart quest={quest} reading={reading} read={read} ruledOut={ruledOut} /> : <Loading of="next part" />;
}

function LoadedPart({ quest, reading, read, ruledOut }: Omit<PartProps, "stop"> & { quest: QuestAnswer }) {
  const { ref, place, answers } = quest;
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const [{ faction: mine }] = useMyGame();
  const readers = readersOf(quest);
  const as = reading.as ?? usualReader(readers, mine?.key, quest);

  const isAsked = answers.length > 1;
  const picked = reading.picked[ref.key];
  const answer = isAsked ? picked?.answer : 0;
  const versions = answers[answer ?? -1] ? versionsOf(quest, answer!) : [];
  const version = versions[picked?.version ?? 0] ?? versions.at(0);

  const opening = linesOf(quest.opening, as, ruledOut);
  const before = linesOf(version?.talk?.before ?? [], as, opening.ruledOut);
  const after = linesOf(version?.talk?.after ?? [], as, before.ruledOut);
  const next = version && nextOf(quest, answer!, version);
  const others = version && version.tasks.length > 0 && otherTasksInWords(version.tasks);

  /** The address goes along with what the reader opens, and a step back leaves the book. */
  const pick = (answer: number, version: number) => {
    const { quest: to, place: at } = nextOf(quest, answer, versionsOf(quest, answer)[version]) ?? { quest: ref, place };
    navigate(bookAddress(to), {
      replace: true,
      state: { quest: to, place: at, stays: true, reading: { ...reading, picked: { ...reading.picked, [ref.key]: { answer, version } } } } satisfies QuestState,
    });
  };
  const readAs = (as: string) => navigate(pathname + search, { replace: true, state: { ...(state as QuestState), stays: true, reading: { ...reading, as } } });

  return (
    <>
      {addressOf(ref) === pathname && <QuestSeo quest={quest} />}
      <section id={partId(ref)} className={styles.part} aria-label={stopInWords({ quest: ref, place })}>
        <PartHead quest={quest} last={read.at(-1)} />
        {readers.length > 0 && !read.some((one) => readersOf(one).length > 0) && (
          <Toolbar>
            <span aria-hidden="true">Read as:</span>
            <Choice label="Read as" options={readers} value={as} onChange={readAs} />
          </Toolbar>
        )}
        <Pages lines={opening.lines} />
        {isAsked && (
          <Buttons
            title="What do you answer?"
            className={styles.answers}
            options={answers.map(({ word }) => word)}
            pressed={answer}
            onPress={(index) => pick(index, 0)}
          />
        )}
        {version && (
          <Fragment key={answer}>
            {versions.length > 1 && (
              <Buttons
                title="What is said depends on the task that the game picks:"
                className={styles.versions}
                options={versions.map(({ tasks }, index) => (
                  <Objective key={index} task={tasks.at(0)} isAnswer={isAsked} />
                ))}
                pressed={versions.indexOf(version)}
                onPress={(index) => pick(answer!, index)}
              />
            )}
            <Fragment key={versions.indexOf(version)}>
              <Pages lines={before.lines} />
              <OtherTalks version={version} of="before" as={as} ruledOut={opening.ruledOut} />
              <p className={styles.objective}>
                <span className="kicker">Objective</span> <Objective task={version.tasks.at(0)} isAnswer={isAsked} />{" "}
                {others && <small>{others}</small>}
              </p>
              <Pages lines={after.lines} />
              <OtherTalks version={version} of="after" as={as} ruledOut={before.ruledOut} />
            </Fragment>
          </Fragment>
        )}
        {version?.tasks.at(0)?.last && <p className={styles.end}>{place ? "The story ends here." : "The quest ends here."}</p>}
      </section>
      {next && <NextPart stop={next} reading={reading} read={[...read, quest]} ruledOut={after.ruledOut} />}
    </>
  );
}

function NextPart(props: PartProps) {
  const { stop, read } = props;
  // Whoever takes this road comes by a step again that stands above.
  if (read.some(({ ref }) => ref.key === stop.quest.key)) {
    return <p className={styles.end}>From here it goes back to {stop.place ? inSentence(placeInWords(stop.place)) : stop.quest.name}.</p>;
  }
  return (
    <Answer key={stop.quest.key} of="next part">
      <Part {...props} />
    </Answer>
  );
}

/** Where one is in the story, with the way back to the step. The first part has the head of the page. */
function PartHead({ quest: { ref, place, text }, last }: { quest: QuestAnswer; last?: QuestAnswer }) {
  const isNewName = last && (last.ref.name !== ref.name || last.place?.chapter !== place?.chapter);
  const isNewText = text && (!last?.text || textInWords(last.text) !== textInWords(text));
  return (
    <>
      {last && (
        <div className={styles.head}>
          <p className="kicker">{stopInWords({ quest: ref, place })}</p>
          <Link to={addressOf(ref) ?? ""} state={{ quest: ref, place } satisfies QuestState}>
            Objectives <span aria-hidden="true">›</span>
          </Link>
        </div>
      )}
      {isNewName && (
        <h2>
          {place && <ChapterMark number={place.chapter} />} {ref.name}
        </h2>
      )}
      {isNewText && (
        <p className={styles.about}>
          <GameText text={text} />
        </p>
      )}
    </>
  );
}

interface ButtonsProps {
  title: string;
  className: string;
  options: ReactNode[];
  pressed?: number;
  onPress: (index: number) => void;
}

/** What is said below them depends on them. */
function Buttons({ title, className, options, pressed, onPress }: ButtonsProps) {
  const box = useRef<HTMLElement>(null);
  const isWaiting = useRef(false);
  // The keyboard goes on with the first line that is new. Nothing scrolls: the reader is still at the end of the last one.
  useEffect(() => {
    const first = box.current?.nextElementSibling;
    if (!isWaiting.current || !(first instanceof HTMLElement)) return;
    isWaiting.current = false;
    first.tabIndex = -1;
    first.focus({ preventScroll: true });
  }, [pressed]);
  return (
    <section ref={box} className={className} aria-label={title}>
      <p className={className === styles.answers ? "kicker" : undefined}>{title}</p>
      <div>
        {options.map((option, index) => (
          <button
            key={index}
            aria-pressed={index === pressed}
            onClick={() => {
              if (index === pressed) return;
              isWaiting.current = true;
              onPress(index);
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  );
}

const Pages = ({ lines }: { lines: Line[] }) =>
  lines.map(({ page, onlyIf, others }, index) => (
    <Fragment key={index}>
      {page && <Page page={page} onlyIf={onlyIf} last={lines[index - 1]?.page} />}
      {others.length > 0 && (
        <details className={styles.other}>
          <summary>Said in another case</summary>
          {others.map((other, index) => (
            <Fragment key={index}>
              {other.onlyIf && <p className="muted">If {other.onlyIf}:</p>}
              <Page page={other} />
            </Fragment>
          ))}
        </details>
      )}
    </Fragment>
  ));

/** `last`: the page before it. The name of a speaker stands once, over all that he says in a row. */
function Page({ page, onlyIf, last }: { page: TalkPage; onlyIf?: string; last?: TalkPage }) {
  const { role } = page.by;
  const isNarrator = role === "narrator";
  const forWhom = forWhomInWords(page);
  const goesOn = !!last && isSameSpeaker(last, page);
  const look = [styles.page, isNarrator && styles.narrator, role === "leader" && styles.leader, goesOn && styles.goesOn];
  return (
    <div className={look.filter(Boolean).join(" ")}>
      {(!goesOn || forWhom || onlyIf) && (
        <div className={styles.by}>
          {!goesOn && <strong className={isNarrator ? styles.unseen : undefined}>{speakerInWords(page) ?? "Narrator"}</strong>} {forWhom && <small>{forWhom}</small>}
          {onlyIf && (
            <details>
              <summary>Not always said</summary>
              Only if {onlyIf}.
            </details>
          )}
        </div>
      )}
      <p>
        <GameText text={page.text} />
      </p>
    </div>
  );
}

interface OtherTalksProps {
  version: Version;
  of: "before" | "after";
  as: string;
  ruledOut: string[];
}

/** Around the same task something else can be said. The file does not say when. */
function OtherTalks({ version: { talk, others }, of, as, ruledOut }: OtherTalksProps) {
  const isOther = (other: Talk) => other[of].length > 0 && JSON.stringify(other[of]) !== JSON.stringify(talk?.[of]);
  return others.filter(isOther).map((other, index) => (
    <details key={index} className={styles.other}>
      <summary>Said in another case</summary>
      <Pages lines={linesOf(other[of], as, ruledOut).lines} />
    </details>
  ));
}

