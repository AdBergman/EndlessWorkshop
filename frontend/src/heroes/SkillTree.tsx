import { activeInWords } from "@/game/activeWords";
import { EffectLines } from "@/game/GameText";
import type { Ref } from "@/game/types";
import { WithStatusWords } from "@/game/WithStatusWords";
import { CopyButton } from "@/parts/CopyButton";
import { Icon } from "@/parts/Icon";
import { Key } from "@/parts/Key";
import { useShowsKeys } from "@/parts/useShowsKeys";
import { walkNames } from "@/parts/walkNames";
import { bringIntoView } from "./bringIntoView";
import { skillIcon } from "./heroIcons";
import { LeadsTo } from "./LeadsTo";
import { levelsOf, placeOfLevel, type LearnedSkill } from "./skillList";
import styles from "./SkillTree.module.css";
import { levelInWords } from "./words";

interface SkillTreeProps {
  /** What passes the search, of one class of one faction. */
  skills: LearnedSkill[];
  /** Also those that the search hides: a skill can lead to one of them. */
  all: LearnedSkill[];
  openKey?: string;
  onJump: (skill: Ref) => void;
}

/** A column for each level that opens skills, because a level is what a player waits for. Nothing has to be opened. */
export function SkillTree({ skills, all, openKey, onJump }: SkillTreeProps) {
  const [showsKeys] = useShowsKeys();
  const levels = levelsOf(skills).map((level) => ({ level, parts: partsOf(skills.filter((skill) => skill.level === level)) }));
  const first = levels[0]?.parts[0].skills[0];
  return (
    <div className={styles.tree} onKeyDown={walkNames}>
      {levels.map(({ level, parts }) => (
        <section key={level} id={placeOfLevel(level)} tabIndex={-1} className={styles.level} aria-labelledby={`${placeOfLevel(level)}-name`}>
          <h2 id={`${placeOfLevel(level)}-name`}>{levelInWords(level)}</h2>
          {parts.map(({ title, skills }) => (
            <div key={title} className={styles.part}>
              <h3>{title}</h3>
              {skills.map((skill) => (
                <article
                  key={skill.ref.key}
                  id={skill.ref.key}
                  ref={skill.ref.key === openKey ? bringIntoView : undefined}
                  aria-current={skill.ref.key === openKey || undefined}
                  data-name
                  // The Tab key comes to the first one only, and the arrows go on from there.
                  tabIndex={skill === first ? 0 : -1}
                >
                  {skillIcon(skill.ref.key) && <Icon src={skillIcon(skill.ref.key)!} className={styles.icon} />}
                  <div>
                    <h4>{skill.ref.name}</h4>
                    {skill.active && <small className={styles.used}>Active, {activeInWords(skill.active)}</small>}
                    <WithStatusWords lines={skill.effects}>
                      <EffectLines effects={skill.effects} never={skill.never} />
                    </WithStatusWords>
                    <LeadsTo skill={skill} all={all} onJump={onJump} />
                    {showsKeys && (
                      <CopyButton className={styles.key} text={() => skill.ref.key}>
                        <Key of={skill.ref.key} />
                      </CopyButton>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

/** What only these heroes can learn stands first, and what every hero can learn last. */
function partsOf(skills: LearnedSkill[]): { title: string; skills: LearnedSkill[] }[] {
  const parts = new Map<string, LearnedSkill[]>();
  for (const skill of skills.toSorted((a, b) => a.learnersPlace - b.learnersPlace)) {
    const title = skill.learnersPlace === 0 ? `Only ${skill.learners}` : skill.learners;
    parts.set(title, [...(parts.get(title) ?? []), skill]);
  }
  return [...parts].map(([title, skills]) => ({ title, skills }));
}
