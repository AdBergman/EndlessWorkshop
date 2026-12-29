import { Link } from "react-router-dom";
import { activeFacts } from "@/game/activeWords";
import { changed } from "@/app/useAddress";
import { joinAlike } from "@/game/joinedLines";
import { linkedOnce } from "@/game/linkedOnce";
import { LinesInRow } from "@/game/LinesInRow";
import type { Ref } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import type { Column } from "@/parts/DataTable";
import { Icon } from "@/parts/Icon";
import { skillIcon } from "./heroIcons";
import { LeadsTo } from "./LeadsTo";
import type { LearnedSkill } from "./skillList";
import styles from "./skillColumns.module.css";
import { levelInWords } from "./words";

interface ColumnNeeds {
  all: LearnedSkill[];
  /** The one that stands first. The Tab key comes to it only, and the arrows go on from there. */
  first?: LearnedSkill;
  onJump: (skill: Ref) => void;
  /** Takes the sorting away. Undefined where there is none, and the rows stand under their levels. */
  onByLevel?: () => void;
}

/** The row says all there is of a skill, also what a status does that it names. So there is nothing to open. */
export function skillColumns({ all, first, onJump, onByLevel }: ColumnNeeds): Column<LearnedSkill>[] {
  return [
    {
      id: "name",
      title: "Skill",
      className: styles.skill,
      wraps: 150,
      beside: onByLevel && (
        <button className={`link ${styles.byLevel}`} onClick={onByLevel}>
          By level
        </button>
      ),
      sortValue: ({ ref }) => ref.name,
      cell: (skill) => (
        <div className={styles.its} data-hangs>
          {skillIcon(skill.ref.key) && <Icon src={skillIcon(skill.ref.key)!} className={styles.icon} />}
          <span id={skill.ref.key} data-name tabIndex={skill === first ? 0 : -1} className={styles.name}>
            {skill.ref.name}
          </span>
        </div>
      ),
    },
    ...(onByLevel ? [level] : []),
    {
      id: "does",
      title: "Effect",
      className: styles.does,
      wraps: 230,
      place: "text",
      cell: (skill) => (
        <>
          <Used className={styles.folded} {...skill} />
          <Does {...skill} />
          <LeadsTo skill={skill} all={all} onJump={onJump} />
        </>
      ),
    },
    {
      id: "used",
      title: "Use",
      className: styles.used,
      wraps: 150,
      // There, and on a phone, it stands above what the skill does: the class "folded".
      leavesBelow: 770,
      cell: (skill) => <Used {...skill} />,
    },
    {
      id: "learners",
      title: "Heroes",
      wraps: 130,
      place: "top",
      sortValue: ({ learners }) => learners,
      // To the tree of a class of a faction, or to all that a class or a faction can learn.
      cell: ({ learners, whose }) => (whose ? <Link to={changed("/heroes", { view: "skills", ...whose })}>{learners}</Link> : learners),
    },
  ];
}

const sentence = (words: string) => words[0].toUpperCase() + words.slice(1);

const level: Column<LearnedSkill> = {
  id: "level",
  title: "Level",
  place: "text",
  sortValue: ({ level }) => level,
  cell: ({ level }) => levelInWords(level),
};

function Does({ effects, never }: LearnedSkill) {
  const lines = linkedOnce(joinAlike(effects));
  return (
    <WithStatusWords lines={lines}>
      <LinesInRow effects={lines} never={never && linkedOnce(never)} />
    </WithStatusWords>
  );
}

/** Only some are used by the player. All others work by themselves. */
function Used({ active, className }: LearnedSkill & { className?: string }) {
  if (!active) return null;
  const [use, ...others] = activeFacts(active);
  return [`Active, ${use}`, ...others.map(sentence)].map((fact) => (
    <div key={fact} className={className}>
      {fact}
    </div>
  ));
}
