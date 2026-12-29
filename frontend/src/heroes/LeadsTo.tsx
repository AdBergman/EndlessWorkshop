import type { Ref } from "@/game/types";
import styles from "./LeadsTo.module.css";
import type { LearnedSkill } from "./skillList";

interface LeadsToProps {
  skill: LearnedSkill;
  all: LearnedSkill[];
  onJump: (skill: Ref) => void;
}

/** What a skill needs first, and what takes its place later. The names lead there. */
export function LeadsTo({ skill, all, onJump }: LeadsToProps) {
  const name = (ref: Ref) => <button className="link" onClick={() => onJump(ref)}>{ref.name}</button>;
  return (
    <>
      {skill.needs.map((needed) => (
        <span key={needed.key} className={styles.leads}>
          Requires {name(needed)}
        </span>
      ))}
      {skill.replacedBy.map((better) => {
        const known = all.find(({ ref }) => ref.key === better.key);
        const isFree = known && !known.needs.some(({ key }) => key === skill.ref.key);
        return (
          <span key={better.key} className={styles.leads}>
            Replaced by {name(better)}
            {known && (known.level > 0 ? ` at level ${known.level}` : " from the start")}
            {isFree && ", which does not require it"}
          </span>
        );
      })}
    </>
  );
}
