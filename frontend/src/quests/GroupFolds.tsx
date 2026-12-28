import type { Outcomes, QuestAnswerOption, QuestRow } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { phone, useMedia } from "@/parts/useMedia";
import { CanGet, isAmong } from "./canGet";
import { groups, questsOf, stepInWords, type GroupOfQuests } from "./groups";
import { KeptFold } from "./KeptFold";
import { Objective, Row } from "./Row";
import { StepLink } from "./StepLink";
import { otherTasksInWords } from "./tasks";
import { ownersInWords } from "./words";
import foldBox from "./foldBox.module.css";
import styles from "./GroupFolds.module.css";

interface GroupFoldsProps {
  /** All quests that belong to no story. Undefined while they are on the way. */
  quests?: QuestRow[];
  /** Whose quests they are. Without one they are those of all factions. */
  faction?: Ref;
}

/** The quests that belong to no story, each kind in a fold of its own. */
export const GroupFolds = ({ quests, faction }: GroupFoldsProps) =>
  groups.map((group) => {
    const { name, says } = group;
    const ofGroup = quests && questsOf(group, quests, faction);
    if (ofGroup?.length === 0) {
      return faction && (
        <p key={name} className={foldBox.fold}>
          <strong>{name}</strong> <small>None for the {faction.name}</small>
        </p>
      );
    }
    return (
      <KeptFold
        key={name}
        id={name}
        className={foldBox.fold}
        title={
          <>
            <strong>{name}</strong> <small>{[ofGroup?.length, says].filter(Boolean).join(" · ")}</small>
          </>
        }
      >
        {ofGroup ? <Table group={group} quests={ofGroup} faction={faction} /> : <p role="status">Loading quests</p>}
      </KeptFold>
    );
  });

interface TableProps {
  group: GroupOfQuests;
  quests: QuestRow[];
  faction?: Ref;
}

function Table({ group, quests, faction }: TableProps) {
  const onPhone = useMedia(phone);
  const ofVillages = group.of.includes("village");
  const isPicked = quests.some(({ answers }) => answers.some(({ tasks }) => tasks.length > 1));
  // What ends all of them stands once, and a failure before what only cancels them.
  const ends = quests[0].endsWhen
    .filter(({ text }) => quests.every(({ endsWhen }) => endsWhen.some((end) => end.text === text)))
    .toSorted((a, b) => Number(b.failed) - Number(a.failed));
  return (
    <div className={styles.table}>
      {isPicked && <p className={styles.note}>Of several tasks the game picks one when the quest begins.</p>}
      {ends.map(({ failed, text }) => (
        <p key={text} className={styles.note}>
          <strong>{failed ? "Fails when:" : "Cancelled when:"}</strong> {text}.
        </p>
      ))}
      {!onPhone && (
        <div className={styles.titles}>
          <p className="kicker">Objective</p>
          <p className="kicker">{ofVillages ? "Rewards, besides the Pacification" : "Rewards"}</p>
        </div>
      )}
      <ul className={styles.quests}>
        {quests.map((quest) => (
          <li key={quest.ref.key}>
            <p className={styles.name}>
              <StepLink stop={{ quest: quest.ref }} id={quest.ref.key} className={styles.link}>
                {quest.ref.name}
              </StepLink>
              {[
                stepInWords(quest, quests),
                quest.minorFaction?.name,
                // The others are for most, and the quest says for whom.
                !faction && quest.group === "awakening" && ownersInWords(quest),
              ].map(
                (words) => words && <small key={words}>{words}</small>,
              )}
            </p>
            {onPhone ? <p className={styles.short}>{inShort(quest.answers)}</p> : (
              <CanGet value={isAmong(faction ? [faction] : quest.factions)}>
                <Lines quest={quest} ofVillages={ofVillages} />
              </CanGet>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** On a phone: the words on the buttons, or the first task. The quest has the rest. */
function inShort(answers: QuestAnswerOption[]) {
  const words = answers.flatMap(({ word }) => word ?? []);
  if (words.length > 0) return words.join(" · ");
  const [{ tasks }] = answers;
  const others = tasks.length > 0 && otherTasksInWords(tasks);
  return (
    <>
      <Objective task={tasks.at(0)} isAnswer={false} /> {others && <small>{others}</small>}
    </>
  );
}

const nothing: Outcomes = { shown: [], notShown: [] };

/** One line for each task of each answer. */
const Lines = ({ quest: { answers }, ofVillages }: { quest: QuestRow; ofVillages: boolean }) => (
  <ul className={styles.lines}>
    {answers.flatMap(({ word, tasks, gives }, answer) =>
      tasks.map((task, index) => {
        const highest = otherTasksInWords([task]);
        const { shown, notShown } = gives ?? task.gives ?? nothing;
        const others = ofVillages ? shown.filter(({ sort }) => sort !== "pacification") : shown;
        const pacifies = others.length < shown.length;
        return (
          <Row
            key={`${answer} ${index}`}
            word={word}
            objective={
              <>
                <Objective task={task} isAnswer={word !== undefined} /> {highest && <small>{highest}</small>}
                {task.failsWhen.map((sentence) => (
                  <small key={sentence} className={styles.more}>
                    {sentence}.
                  </small>
                ))}
                {ofVillages && !pacifies && <small className={styles.more}>With this task no Pacification.</small>}
              </>
            }
            gives={[{ shown: others, notShown }]}
            nothing={pacifies ? "Only the Pacification" : "No reward"}
          />
        );
      }),
    )}
  </ul>
);
