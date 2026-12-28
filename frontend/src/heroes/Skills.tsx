import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { titleOf } from "@/app/titles";
import { useAddress } from "@/app/useAddress";
import { TabTitle } from "@/components/Seo/TabTitle";
import type { HeroesAnswer } from "@/game/heroTypes";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import type { Ref } from "@/game/types";
import { DataTable } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { HowItWorks } from "@/parts/HowItWorks";
import page from "@/parts/TablePage.module.css";
import { phone, useMedia } from "@/parts/useMedia";
import { AboutSkills } from "./AboutSkills";
import { bringIntoView } from "./bringIntoView";
import { EveryClass } from "./EveryClass";
import { HowSkillsWork } from "./HowSkillsWork";
import { skillColumns } from "./skillColumns";
import { SkillFilters } from "./SkillFilters";
import { levelsOf, noFaction, placeOfLevel, skillsFor } from "./skillList";
import { SkillTree } from "./SkillTree";
import { levelInWords, plural } from "./words";

interface SkillsProps {
  answer: HeroesAnswer;
  /** False while the answer is on the way. */
  isThere: boolean;
  tabs: ListTab[];
}

/** What to learn: the tree of one class of one faction, or a table of all that some heroes can learn. */
export function Skills({ answer, isThere, tabs }: SkillsProps) {
  const { heroes, classes, skills } = answer;
  const { params, go } = useAddress();
  const { faction, heroClass, learners, all, result } = skillsFor(answer, params);
  const who = whoInWords(faction, heroClass);
  const ofClass = classes.find(({ name }) => name === heroClass);
  // What a tree still needs.
  const missing = [!faction && "a faction", !heroClass && "a class"].filter(Boolean).join(" and ");
  const onPhone = useMedia(phone);

  const { found, onlyOutside } = result;
  const levels = levelsOf(found);
  // The tree has no room for what others learn. The table says who does.
  const isTree = faction && heroClass && found.length > 0 && onlyOutside.length === 0;

  const question = params.get("q") ?? "";
  const openKey = params.get("open") ?? undefined;
  const opened = skills.find(({ ref }) => ref.key === openKey);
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
        groups={levels.map((level) => {
          const rows = found.filter((skill) => skill.level === level);
          return { id: placeOfLevel(level), rows, heading: <GroupHeading title={levelInWords(level)} amount={rows.length} /> };
        })}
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
      {opened && <TabTitle title={titleOf(opened)} />}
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
          <AboutSkills
            attributes={answer.attributes}
            heroClass={ofClass}
            learners={learners}
            hero={learners.find(({ ref }) => ref.key === params.get("hero"))}
            levels={levels}
          />
          <SkillTree skills={found} all={all} openKey={openKey} onJump={jumpTo} />
        </div>
      ) : (
        <>
          <HowItWorks sentence={missing && `Choose ${missing} to see its tree`} title="How skills work">
            <HowSkillsWork heroClass={ofClass} />
          </HowItWorks>
          {table(!isThere ? "Loading skills" : question ? <NothingFound one="skill" question={question} tabs={tabs} /> : nobody)}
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
