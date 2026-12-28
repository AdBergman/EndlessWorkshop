import { Link } from "react-router-dom";
import { activeInWords } from "@/game/activeWords";
import { changed } from "@/app/useAddress";
import { LinesInRow } from "@/game/LinesInRow";
import type { Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { Icon } from "@/parts/Icon";
import { skillIcon } from "./heroIcons";
import { LeadsTo } from "./LeadsTo";
import type { LearnedSkill } from "./skillList";
import styles from "./skillColumns.module.css";

interface ColumnNeeds {
  all: LearnedSkill[];
  /** The one that stands first. The Tab key comes to it only, and the arrows go on from there. */
  first?: LearnedSkill;
  onJump: (skill: Ref) => void;
}

export function skillColumns({ all, first, onJump }: ColumnNeeds): Column<LearnedSkill>[] {
  return [
    {
      id: "name",
      title: "Skill",
      wraps: 150,
      cell: (skill) => (
        <div className={styles.its}>
          {skillIcon(skill.ref.key) && <Icon src={skillIcon(skill.ref.key)!} className={styles.icon} />}
          <span id={skill.ref.key} data-name tabIndex={skill === first ? 0 : -1} className={styles.name}>
            {skill.ref.name}
          </span>
        </div>
      ),
    },
    {
      id: "does",
      title: "What it does",
      wraps: 230,
      place: "text",
      cell: (skill) => (
        <>
          <Used className={styles.folded} {...skill} />
          <LinesInRow effects={skill.effects} never={skill.never} />
          <LeadsTo skill={skill} all={all} onJump={onJump} />
        </>
      ),
    },
    {
      id: "used",
      title: "Used",
      wraps: 150,
      // There, and on a phone, it stands above what the skill does: the class "folded".
      leavesBelow: 770,
      cell: (skill) => <Used {...skill} />,
    },
    {
      id: "learners",
      title: "Who can learn it",
      wraps: 130,
      place: "top",
      // To the tree of a class of a faction, or to all that a class or a faction can learn.
      cell: ({ learners, whose }) => (whose ? <Link to={changed("/heroes", { view: "skills", ...whose })}>{learners}</Link> : learners),
    },
  ];
}

const Used = ({ active, className }: LearnedSkill & { className?: string }) =>
  active && <small className={className}>Active, {activeInWords(active)}</small>;
