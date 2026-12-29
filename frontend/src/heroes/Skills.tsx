import { flushSync } from "react-dom";
import { titleOf } from "@/app/titles";
import { useAddress } from "@/app/useAddress";
import { TabTitle } from "@/components/Seo/TabTitle";
import { Amounts } from "@/game/AboutAmounts";
import type { HeroesAnswer } from "@/game/heroTypes";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import type { Ref } from "@/game/types";
import { DataTable } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Explained } from "@/parts/HowItWorks";
import { TakeAlong } from "@/parts/TakeAlong";
import { sorted, sortingFrom } from "@/parts/sorted";
import { phone, useMedia } from "@/parts/useMedia";
import { bringIntoView } from "./bringIntoView";
import { EveryClass } from "./EveryClass";
import { HowSkillsWork } from "./HowSkillsWork";
import { skillColumns } from "./skillColumns";
import { SkillFilters } from "./SkillFilters";
import { levelsOf, noFaction, placeOfLevel, skillsFor, type LearnedSkill } from "./skillList";
import { SkillTree } from "./SkillTree";
import styles from "./SkillTree.module.css";
import { skillRows } from "./taken";
import { WhoseSkills } from "./WhoseSkills";
import { levelInWords, plural } from "./words";

interface SkillsProps {
  answer: HeroesAnswer;
  /** False while the answer is on the way. */
  isThere: boolean;
  tabs: ListTab[];
}

/** What to learn: the tree of one class of one faction, or a table of all that some heroes can learn. */
export function Skills({ answer, isThere, tabs }: SkillsProps) {
  const { classes, skills } = answer;
  const { params, go, adjust } = useAddress();
  const { faction, heroClass, learners, all, result } = skillsFor(answer, params);
  const onPhone = useMedia(phone);

  const { found, onlyOutside } = result;
  const levels = levelsOf(found);
  // The tree has no room for what others learn. The table says who does.
  const isTree = faction && heroClass && found.length > 0 && onlyOutside.length === 0;

  const needs = { all, onJump: jumpTo, onByLevel: () => adjust({ sort: null }) };
  const asked = sortingFrom(params.get("sort"));
  // An address can ask for a column that is not there.
  const sorting = skillColumns(needs).some(({ id, sortValue }) => id === asked?.column && sortValue) ? asked : undefined;
  const rows = sorted(found, skillColumns(needs), sorting ?? { column: "level", down: false });

  const question = params.get("q") ?? "";
  const openKey = params.get("open") ?? undefined;
  const opened = skills.find(({ ref }) => ref.key === openKey);
  /** To another skill, also to one that the search hides. */
  function jumpTo({ key }: Ref) {
    const isHidden = !found.some(({ ref }) => ref.key === key);
    flushSync(() => go({ open: key, ...(isHidden && { q: null }) }));
    bringIntoView(document.getElementById(key));
  }

  const nothing = question ? (
    <NothingFound one="skill" question={question} tabs={tabs} />
  ) : (
    <>
      No {heroClass} among the {whoInWords(faction, "")}. <EveryClass />
    </>
  );
  return (
    <SkillFilters
      answer={answer}
      all={all}
      faction={faction?.value ?? ""}
      heroClass={heroClass}
      who={whoInWords(faction, heroClass)}
      result={isThere ? result : undefined}
      tabs={tabs}
      whole={<TakeAlong name="skills" table="Skills" rows={() => skillRows(rows)} />}
    >
      {opened && <TabTitle title={titleOf(opened)} />}
      {isTree ? (
        <>
          <WhoseSkills learners={learners} hero={learners.find(({ ref }) => ref.key === params.get("hero"))} attributes={answer.attributes} />
          {onPhone && <LevelLinks levels={levels} />}
          <SkillTree skills={found} all={all} openKey={openKey} onJump={jumpTo} />
        </>
      ) : (
        <DataTable
          label="Skills"
          // A sorted list has the way back in them.
          hideTitles={(onPhone && !sorting) || undefined}
          columns={skillColumns({ ...needs, first: rows[0], onByLevel: sorting && needs.onByLevel })}
          rows={rows}
          groups={sorting ? undefined : levels.map((level) => groupOf(level, rows))}
          sorting={sorting}
          onSort={(sort) => adjust({ sort })}
          rowKey={(skill) => skill.ref.key}
          hasKeys
          openKey={openKey}
          empty={isThere ? nothing : "Loading skills"}
        />
      )}
      {isThere && (
        <Explained id="skills" title="How skills work">
          <HowSkillsWork heroClass={classes.find(({ name }) => name === heroClass)} />
          <Amounts things={skills} />
        </Explained>
      )}
    </SkillFilters>
  );
}

function groupOf(level: number, skills: LearnedSkill[]) {
  const rows = skills.filter((skill) => skill.level === level);
  return { id: placeOfLevel(level), rows, heading: <GroupHeading title={levelInWords(level)} amount={rows.length} /> };
}

/** On a phone the levels stand under each other. */
const LevelLinks = ({ levels }: { levels: number[] }) => (
  <nav aria-label="Levels" className={styles.levels}>
    {levels.map((level) => (
      <button key={level} onClick={() => goTo(placeOfLevel(level))}>
        {level === 0 ? "From the start" : `Level ${level}`}
      </button>
    ))}
  </nav>
);

function goTo(place: string) {
  const level = document.getElementById(place);
  level?.scrollIntoView();
  level?.focus({ preventScroll: true });
}

/** "Last Lords Defenders", "heroes of the Last Lords", "Defenders", "heroes". */
function whoInWords(faction: { value: string; name: string } | undefined, heroClass: string): string {
  const learners = heroClass ? plural(heroClass) : "heroes";
  if (!faction) return learners;
  if (faction.value === noFaction) return `${learners} of no faction`;
  return heroClass ? `${faction.name} ${learners}` : `${learners} of the ${faction.name}`;
}
