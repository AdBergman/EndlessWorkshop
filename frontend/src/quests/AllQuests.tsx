import { use } from "react";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { Emblem } from "@/game/Emblem";
import { load } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Outcomes, QuestAnswerOption, QuestRow, QuestsAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import type { RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Explained, Part } from "@/parts/HowItWorks";
import { thenToCount } from "@/parts/thenToCount";
import { phone, useMedia } from "@/parts/useMedia";
import { CanGet, isAmong } from "./canGet";
import { inShort, linesOf, type Line } from "./gives";
import { count, factionWith, groups, groupWith, questsOf, stepInWords, type GroupOfQuests } from "./groups";
import { Explains, firstWithNumbers, useExplains } from "./ladder";
import { QuestTable, type NameRow } from "./QuestTable";
import { Objective, Objectives, Row } from "./Row";
import { sharedOf } from "./shared";
import { StepLink } from "./StepLink";
import { StoryLink } from "./StoryLink";
import { otherTasksInWords } from "./tasks";
import { ownersInWords } from "./words";
import styles from "./QuestTable.module.css";

interface AllQuestsProps {
  /** Only this one. */
  kind?: string;
  /** Only those that this faction can get. */
  factionKey?: string;
}

/** The stories, and after them the quests that belong to none. */
export const AllQuests = (props: AllQuestsProps) => (
  <Answer of="quests">
    <Lists {...props} />
  </Answer>
);

function Lists({ kind, factionKey }: AllQuestsProps) {
  const quests = use(load<QuestsAnswer>("/quests"));
  const { filterBy } = useAddress();
  const onPhone = useMedia(phone);
  usePlaceOfAddress(true);
  const group = groupWith(kind);
  const faction = factionWith(quests, factionKey);
  const shown = (group ? [group] : groups)
    .map((one) => ({ of: one, quests: questsOf(one, quests.others, faction) }))
    .filter((one) => one.quests.length > 0);
  return (
    <>
      {group && faction && (
        <p className={styles.whose}>
          For the {faction.name}.{" "}
          <button className="link" onClick={() => thenToCount(() => filterBy({ faction: null }))}>
            Show all factions
          </button>
        </p>
      )}
      <Explains value={firstWithNumbers(shown.flatMap((one) => one.quests.flatMap(({ answers }) => answers)))}>
        <QuestTable
          one="Quest"
          what="Objective and reward"
          groups={[...(group ? [] : [storiesOf(quests, onPhone)]), ...shown.map((one) => groupOf(one.of, one.quests, faction, onPhone))]}
          empty={`None${faction ? ` for the ${faction.name}` : ""}.`}
        />
      </Explains>
      {shown.length > 0 && (
        <Explained id="quests" title="How these quests work">
          {shown.map((one) => (
            <HowTheyWork key={one.of.id} group={one.of} quests={one.quests} />
          ))}
        </Explained>
      )}
    </>
  );
}

const storiesOf = ({ stories }: QuestsAnswer, onPhone: boolean): RowGroup<NameRow> => ({
  id: "stories",
  heading: <GroupHeading title="Stories" amount={stories.length} note="One for each faction, with its first objective" />,
  rows: stories.map(({ faction, chapters, choices, begins }) => ({
    key: faction.key,
    name: (
      <StoryLink faction={faction} data-opens>
        <Emblem faction={faction} />
        {faction.name}
      </StoryLink>
    ),
    says: [[count(chapters, "chapter"), choices > 0 && count(choices, "choice")].filter(Boolean).join(", ")],
    what: onPhone ? (
      <InShort answers={begins} />
    ) : (
      <CanGet value={isAmong([faction])}>
        <FirstStep answers={begins} />
      </CanGet>
    ),
  })),
});

/** How a story begins, short enough that all stories stand on one screen. Its page has all of it, also what the game does not show. */
const FirstStep = ({ answers }: { answers: QuestAnswerOption[] }) => (
  <ul className={styles.lines}>
    {answers.map((answer, index) => {
      const lines = linesOf(answer);
      const objective = (line: number) => <Objectives lines={lines} index={line} isAnswer={answer.word !== undefined} isShort />;
      return (
        <Row
          key={index}
          word={answer.word}
          lines={lines.map((line, index) => ({ ...line, gives: line.gives.map(inShort), hidden: [], objective: objective(index) }))}
          nothing="No reward"
          isPlain
        />
      );
    })}
  </ul>
);

const isOfVillages = ({ of }: GroupOfQuests) => of.includes("village");

function groupOf(group: GroupOfQuests, quests: QuestRow[], faction: Ref | undefined, onPhone: boolean): RowGroup<NameRow> {
  const ofVillages = isOfVillages(group);
  return {
    id: group.id,
    heading: <GroupHeading title={group.name} amount={quests.length} note={group.says} />,
    rows: quests.map((quest) => ({
      key: quest.ref.key,
      name: (
        <StepLink stop={{ quest: quest.ref }} id={quest.ref.key} data-opens>
          {quest.ref.name}
        </StepLink>
      ),
      // The others are for most, and the quest says for whom.
      says: [stepInWords(quest, quests), quest.minorFaction?.name, !faction && quest.group === "awakening" && ownersInWords(quest)],
      what: onPhone ? (
        <InShort answers={quest.answers} />
      ) : (
        <CanGet value={isAmong(faction ? [faction] : quest.factions)}>
          <Lines quest={quest} ofVillages={ofVillages} />
        </CanGet>
      ),
    })),
  };
}

/** What is the same for all quests of a kind. A failure stands before what only cancels them. */
function HowTheyWork({ group, quests }: { group: GroupOfQuests; quests: QuestRow[] }) {
  const isPicked = quests.some(({ answers }) => answers.some(({ tasks }) => tasks.length > 1));
  const ends = quests[0].endsWhen
    .filter(({ text }) => quests.every(({ endsWhen }) => endsWhen.some((end) => end.text === text)))
    .toSorted((a, b) => Number(b.failed) - Number(a.failed));
  return (
    <Part title={group.name}>
      <p>{group.says}.</p>
      {isPicked && <p>With several objectives the game picks one when the quest begins.</p>}
      {isOfVillages(group) && <p>Every objective also pacifies the minor faction that gives the quest, unless the row says otherwise.</p>}
      {ends.map(({ failed, text }) => (
        <p key={text}>
          {failed ? "Failure:" : "Cancellation:"} {text}.
        </p>
      ))}
    </Part>
  );
}

/** On a phone: the words on the buttons, or the first task. The quest has the rest. */
function InShort({ answers }: { answers: QuestAnswerOption[] }) {
  const explains = useExplains();
  const [{ era }] = useMyGame();
  const words = answers.flatMap(({ word }) => word ?? []);
  if (words.length > 0) return words.join(" or ");
  const [{ tasks, decided }] = answers;
  const others = tasks.length > 0 && otherTasksInWords(tasks, decided, explains(tasks[0]), era);
  return (
    <>
      <Objective task={tasks.at(0)} isAnswer={false} /> {others && <small className={styles.when}>{others}</small>}
    </>
  );
}

const nothing: Outcomes = { shown: [], notShown: [] };
const none: Pick<Line, "gives" | "hidden"> = { gives: [], hidden: [] };

/** One row for each task of each answer. A task that all answers share stands once above them. */
function Lines({ quest: { answers }, ofVillages }: { quest: QuestRow; ofVillages: boolean }) {
  // Of a village each task says whether it pacifies.
  const { task: shared } = ofVillages ? {} : sharedOf(answers);
  return (
    <ul className={styles.lines}>
      {shared && <Row className={styles.shared} lines={[{ objective: <WhatToDo line={{ tasks: [shared], ...none }} isAnswer />, ...none }]} />}
      {answers.flatMap(({ word, tasks, decided, gives }, answer) => [
        tasks.length > 1 && !decided && (
          <li key={answer} className="muted">
            The game picks one{word && ` after “${word}”`}:
          </li>
        ),
        ...tasks.map((task, index) => {
          const { shown, notShown } = gives ?? task.gives ?? nothing;
          const others = ofVillages ? shown.filter(({ sort }) => sort !== "pacification") : shown;
          const pacifies = others.length < shown.length;
          const [line] = linesOf({ tasks: [task], gives: { shown: others, notShown } });
          const objective = !shared && (
            <>
              <WhatToDo line={line} isAnswer={word !== undefined} />
              {ofVillages && !pacifies && <small className={styles.more}>No Pacification with this objective.</small>}
            </>
          );
          return (
            <Row
              key={`${answer} ${index}`}
              word={word}
              lines={[{ ...line, objective, ends: undefined }]}
              nothing={pacifies ? "Only the Pacification" : "No reward"}
            />
          );
        }),
      ])}
    </ul>
  );
}

const WhatToDo = ({ line, isAnswer }: { line: Line; isAnswer: boolean }) => (
  <>
    <Objectives lines={[line]} index={0} isAnswer={isAnswer} />
    {line.tasks[0].failsWhen.map((sentence) => (
      <small key={sentence} className={styles.more}>
        {sentence}.
      </small>
    ))}
  </>
);
