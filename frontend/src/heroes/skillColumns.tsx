import type { Ref } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { LeadsTo } from "./LeadsTo";
import { LinesInRow } from "./LinesInRow";
import type { LearnedSkill } from "./skillList";
import styles from "./skillColumns.module.css";
import { activeInWords } from "./words";

interface ColumnNeeds {
  all: LearnedSkill[];
  onJump: (skill: Ref) => void;
}

export function skillColumns({ all, onJump }: ColumnNeeds): Column<LearnedSkill>[] {
  return [
    {
      id: "name",
      title: "Skill",
      wraps: 130,
      cell: ({ ref }) => (
        <span id={ref.key} tabIndex={-1} className={styles.name}>
          {ref.name}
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
          <LinesInRow effects={skill.effects} />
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
