import { activeInWords } from "@/game/activeWords";
import { LinesInRow } from "@/game/LinesInRow";
import type { Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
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
      wraps: 130,
      cell: (skill) => (
        <span id={skill.ref.key} data-name tabIndex={skill === first ? 0 : -1} className={styles.name}>
          {skill.ref.name}
        </span>
      ),
    },
    {
      id: "used",
      title: "Used",
      wraps: 170,
      place: "text",
      cell: ({ active }) =>
        active && (
          <span className={styles.used}>
            <span className={styles.active}>Active</span> {activeInWords(active)}
          </span>
        ),
    },
    {
      id: "does",
      title: "What it does",
      wraps: 300,
      place: "text",
      cell: (skill) => (
        <div className={styles.does}>
          <LinesInRow effects={skill.effects} never={skill.never} />
          <LeadsTo skill={skill} all={all} onJump={onJump} />
        </div>
      ),
    },
    {
      id: "learners",
      title: "Who can learn it",
      wraps: 110,
      place: "top",
      cell: ({ learners }) => <div className={styles.learners}>{learners}</div>,
    },
  ];
}
