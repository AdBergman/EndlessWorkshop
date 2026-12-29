import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { usePlaceOfAddress } from "@/app/place";
import { NotHere } from "@/components/Seo/NotHere";
import { PageIsThere } from "@/components/Seo/PageSeo";
import { Answer } from "@/game/Answer";
import { Emblem } from "@/game/Emblem";
import { useFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { useAnswer, useExtra } from "@/game/load";
import type { QuestAnswer, QuestAnswerOption, QuestPlace, QuestStop, QuestStoryAnswer } from "@/game/questTypes";
import { capitalized } from "@/parts/capitalized";
import { ForModders } from "@/parts/Opened";
import { bookAddress, isBook, storyPath, type QuestState } from "./addresses";
import { AnswerColumn, SharedTask } from "./AnswerColumn";
import { Book } from "./Book";
import { CanGet, isAmong } from "./canGet";
import { flatSteps, nextStanceChoice, withRoads } from "./chapters";
import { Failed } from "./Failed";
import { Explains, firstWithNumbers } from "./ladder";
import { AnswersFirst, PageHead, Parts, Said } from "./PageHead";
import { QuestSeo } from "./QuestSeo";
import { Rewards } from "./Rewards";
import { sharedOf, type Shared } from "./shared";
import { StepLink } from "./StepLink";
import { StoryLink } from "./StoryLink";
import { WhatFollows } from "./WhatFollows";
import { inSentence, kindInWords, ownersInWords, placeInWords, stopInWords, waitInWords } from "./words";
import styles from "./QuestPage.module.css";

/** Everything about one quest: its answers, or what is said in it and after it. */
export function QuestPage({ questKey }: { questKey: string }) {
  const [params] = useSearchParams();
  // What the link that was followed knows already. Links from elsewhere, and other steps of the browser, say nothing.
  const state = useLocation().state as QuestState | null;
  const known = state?.quest?.key === questKey ? state : undefined;
  // The address of a book goes along with its reader, and the page stays that of its first quest.
  const stop = isBook(params) && known?.reading ? known.reading.from : known;
  const path = `/quests/${encodeURIComponent(stop?.quest.key ?? questKey)}`;
  return (
    <Answer
      key={path}
      of="quest"
      failed={(tryAgain, { status }) => (
        <Frame stop={stop}>
          {status === 404 && <NotHere thing="quest" />}
          <Failed of="quest" status={status} tryAgain={tryAgain} />
        </Frame>
      )}
    >
      <LoadedQuest path={path} stop={stop} />
    </Answer>
  );
}

function LoadedQuest({ path, stop }: { path: string; stop?: QuestStop }) {
  const quest = useAnswer<QuestAnswer>(path);
  const [params] = useSearchParams();
  const state = useLocation().state as QuestState | null;
  usePlaceOfAddress(!!quest);
  if (!quest) {
    return (
      <Frame stop={stop}>
        <p role="status" className="muted">
          Loading quest
        </p>
      </Frame>
    );
  }
  const from = { quest: quest.ref, place: quest.place };
  return (
    <Frame stop={from} quest={quest}>
      {isBook(params) ? <Book from={from} reading={state?.reading ?? { from, picked: {} }} /> : <Answers quest={quest} />}
    </Frame>
  );
}

interface FrameProps {
  /** Undefined while nothing is known about the quest. */
  stop?: QuestStop;
  quest?: QuestAnswer;
  children: ReactNode;
}

/** The head is there before the answers, and stays when those cannot be loaded. */
function Frame({ stop, quest, children }: FrameProps) {
  const [params] = useSearchParams();
  const isDialogue = isBook(params);
  const place = stop?.place;
  const first = useStory(isDialogue ? place : undefined)?.steps.at(0);
  return (
    <article className={styles.reading}>
      {quest && (isDialogue ? <PageIsThere /> : <QuestSeo quest={quest} />)}
      <PageHead name={stop?.quest.name ?? "Quest"} facts={stop && place ? placeOf(stop, place) : quest ? kindInWords(quest) : []}>
        {quest && <Parts answers="Objectives" />}
      </PageHead>
      {quest && !quest.reachable && <p className={styles.gone}>No player can reach this quest any more.</p>}
      {isDialogue && first && first.quest.key !== stop?.quest.key && (
        <p className={styles.beginning}>
          <Link to={bookAddress(first.quest)} state={{ quest: first.quest, place: first.place } satisfies QuestState}>
            Read it from the beginning
          </Link>
        </p>
      )}
      <AnswersFirst said={quest && !isDialogue && <WhatIsSaid quest={quest} />}>{children}</AnswersFirst>
    </article>
  );
}

const useStory = (place: QuestPlace | undefined) => useExtra<QuestStoryAnswer>(place && storyPath(place.faction.key));

const placeOf = ({ quest }: QuestStop, place: QuestPlace) => [
  <StoryLink key="story" faction={place.faction} quest={quest}>
    <Emblem faction={place.faction} />
    {place.faction.name}
  </StoryLink>,
  placeInWords(place),
];

/** Where nobody says anything, what the chapter is about. */
function WhatIsSaid({ quest: { question, text } }: { quest: QuestAnswer }) {
  if (question.length > 0) return <Said question={question} />;
  return (
    text && (
      <p className={styles.about}>
        <GameText text={text} />
      </p>
    )
  );
}

function Answers({ quest }: { quest: QuestAnswer }) {
  const { answers, place, comes, endsWhen, group } = quest;
  const story = useStory(place);
  const outcomes = answers.flatMap(({ tasks, gives }) => (gives ? [gives] : tasks.flatMap(({ gives }) => gives ?? [])));
  const pacifies = outcomes.length > 0 && outcomes.every(({ shown }) => shown.some(({ sort }) => sort === "pacification"));
  const again = story && nextStanceChoice(story, quest);
  const allFactions = useFactions([{ onlyFor: quest.factions ?? [] }]);
  const isOne = answers.flatMap(({ tasks }) => tasks).length === 1;
  const shared = sharedOf(answers);
  const follows = (story && flatSteps(story).find((step) => step.quest.key === quest.ref.key)?.roads.flatMap(({ steps }) => steps)) ?? [];
  return (
    <Explains value={firstWithNumbers([...answers, ...withRoads(follows).flatMap((step) => step.answers)])}>
      <CanGet value={isAmong(quest.factions)}>
        {shared.task && <SharedTask quest={quest} task={shared.task} story={shared.story} />}
        <div className={styles.answers} style={{ "--answers": answers.length } as CSSProperties}>
          {answers.map((answer, index) => (
            <AnswerColumn key={index} quest={quest} answer={answer} story={story} pacifies={pacifies} shared={shared} />
          ))}
        </div>
        {shared.gives && (
          <div className={styles.shared}>
            <Rewards gives={shared.gives} faction={place?.faction} pacifies={pacifies} how={`with ${allAnswers(answers)}`} />
          </div>
        )}
      </CanGet>
      <div className={styles.facts}>
        <Meets quest={quest} shared={shared} />
        {again && (
          <p>
            You choose your stance again in <StepLink stop={again}>{inSentence(placeInWords(again.place))}</StepLink>.
          </p>
        )}
        {pacifies && <p>{isOne ? "It" : "Each of them"} also pacifies the minor faction that gives the quest.</p>}
        {comes && <p>{waitInWords(comes)}.</p>}
        {endsWhen.map(({ failed, text }) => (
          <p key={text}>
            <strong>{failed ? "Fails when:" : "Cancelled when:"}</strong> {text}.
          </p>
        ))}
        {group && !place && (
          <p>
            <strong>Who can get it:</strong> {ownersInWords(quest, allFactions)}
          </p>
        )}
      </div>
      {story && <WhatFollows quest={quest} story={story} />}
      <div className={styles.key}>
        <ForModders thing={quest} />
      </div>
    </Explains>
  );
}

const allAnswers = ({ length }: QuestAnswerOption[]) => `${length === 2 ? "both" : `all ${length}`} answers`;

/** Whether it matters later which answer is given. */
function Meets({ quest: { answers, meets, place }, shared: { leadsTo } }: { quest: QuestAnswer; shared: Shared }) {
  if (leadsTo) {
    return (
      <p>
        {capitalized(allAnswers(answers))} lead to <StepLink stop={leadsTo}>{inSentence(stopInWords(leadsTo, place))}</StepLink>.
      </p>
    );
  }
  if (!meets || answers.length < 2) return null;
  return (
    <p>
      {answers.length === 2 ? "Both" : `All ${answers.length}`} roads meet again in{" "}
      <StepLink stop={meets}>{inSentence(stopInWords(meets, place))}</StepLink>.
    </p>
  );
}
