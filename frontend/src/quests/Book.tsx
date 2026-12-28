import { Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Answer, Loading } from "@/game/Answer";
import { GameText } from "@/game/GameText";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { QuestAnswer, QuestStop, Talk } from "@/game/questTypes";
import { textInWords } from "@/game/words";
import { bookAddress, type QuestState } from "./addresses";
import { linesOf, nextOf, readersOfQuest, usualReader, versionsOf, type Reading, type Version } from "./reading";
import { ChapterMark } from "./ChapterMark";
import { partId } from "./partInBook";
import { QuestSeo } from "./QuestSeo";
import { Objective } from "./Row";
import { Buttons, OtherCase, Pages, ReadAs } from "./Talk";
import { otherTasksInWords } from "./tasks";
import { inSentence, placeInWords, stopInWords } from "./words";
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
  const readers = readersOfQuest(quest);
  const as = reading.as ?? usualReader(readers, mine?.key, !quest.factions);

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
        {!read.some((one) => readersOfQuest(one).length > 0) && <ReadAs readers={readers} as={as} onChange={readAs} />}
        <Pages lines={opening.lines} />
        {isAsked && (
          <Buttons
            title="What do you answer?"
            isAnswer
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
                isAnswer={false}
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
    <OtherCase key={index}>
      <Pages lines={linesOf(other[of], as, ruledOut).lines} />
    </OtherCase>
  ));
}

