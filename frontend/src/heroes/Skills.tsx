import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { useAddress } from "@/app/useAddress";
import type { HeroesAnswer } from "@/game/heroTypes";
import type { Ref } from "@/game/types";
import { DataTable } from "@/parts/DataTable";
import page from "@/parts/TablePage.module.css";
import { phone, useMedia } from "@/parts/useMedia";
import { AboutSkills } from "./AboutSkills";
import { bringIntoView } from "./bringIntoView";
import { EveryClass } from "./EveryClass";
import { LevelHeading } from "./LevelHeading";
import { skillColumns } from "./skillColumns";
import { SkillFilters } from "./SkillFilters";
import { factionOptions, findSkills, heroesOf, levelsOf, noFaction, placeOfLevel, skillsOf, withLearners } from "./skillList";
import styles from "./Skills.module.css";
import { SkillTree } from "./SkillTree";
import { plural } from "./words";

interface SkillsProps {
  answer: HeroesAnswer;
  /** False while the answer is on the way. */
  isThere: boolean;
}

/** What to learn: the tree of one class of one faction, or a table of all that some heroes can learn. */
export function Skills({ answer, isThere }: SkillsProps) {
  const { heroes, classes, trees, skills } = answer;
  const { params, go } = useAddress();
  const faction = factionOptions(heroes).find(({ value }) => value === params.get("faction"));
  const heroClass = classes.find(({ name }) => name === params.get("class"))?.name ?? "";
  const who = whoInWords(faction, heroClass);
  const onPhone = useMedia(phone);

  const learners = heroesOf(heroes, faction?.value ?? "", heroClass);
  const all = withLearners(skills, trees);
  const result = findSkills(all, skillsOf(learners, { trees, skills }), params.get("q") ?? "");
  const { found, onlyOutside } = result;
  const levels = levelsOf(found);
  // The tree has no room for what others learn. The table says who does.
  const isTree = faction && heroClass && found.length > 0 && onlyOutside.length === 0;

  const openKey = params.get("open") ?? undefined;
  /** To another skill, also to one that the search hides. */
  const jumpTo = ({ key }: Ref) => {
    const isHidden = !found.some(({ ref }) => ref.key === key);
    flushSync(() => go({ open: key, ...(isHidden && { q: null }) }));
    bringIntoView(document.getElementById(key));
  };

  const table = (empty: ReactNode) => (
    <div className={page.workspace}>
      <DataTable
        label="Skills"
        hideTitles={onPhone}
        columns={skillColumns({ all, first: found.find(({ level }) => level === levels[0]), onJump: jumpTo })}
        rows={found}
        groups={levels.map((level) => ({
          id: placeOfLevel(level),
          rows: found.filter((skill) => skill.level === level),
          heading: <LevelHeading level={level} />,
        }))}
        rowKey={(skill) => skill.ref.key}
        openKey={openKey}
        empty={empty}
      />
    </div>
  );
  const nobody = (
    <>
      No {heroClass} among the {whoInWords(faction, "")}. <EveryClass />
    </>
  );
  return (
    <>
      <SkillFilters
        heroes={heroes}
        classes={classes}
        faction={faction?.value ?? ""}
        heroClass={heroClass}
        who={who}
        all={skills.length}
        result={isThere ? result : undefined}
      />
      {isTree ? (
        <div className={page.long}>
          <AboutSkills {...answer} learners={learners} hero={learners.find(({ ref }) => ref.key === params.get("hero"))} levels={levels} />
          <SkillTree skills={found} all={all} openKey={openKey} onJump={jumpTo} />
        </div>
      ) : (
        <>
          {!(faction && heroClass) && (
            <p className={styles.about}>
              All that {who} can learn. Choose {[!faction && "a faction", !heroClass && "a class"].filter(Boolean).join(" and ")} to see
              its tree.
            </p>
          )}
          {table(!isThere ? "Loading skills" : learners.length === 0 ? nobody : "No matches. Try fewer filters.")}
        </>
      )}
    </>
  );
}

/** "Last Lords Defenders", "heroes of the Last Lords", "Defenders", "heroes". */
function whoInWords(faction: { value: string; name: string } | undefined, heroClass: string): string {
  const learners = heroClass ? plural(heroClass) : "heroes";
  if (!faction) return learners;
  if (faction.value === noFaction) return `${learners} of no faction`;
  return heroClass ? `${faction.name} ${learners}` : `${learners} of the ${faction.name}`;
}
