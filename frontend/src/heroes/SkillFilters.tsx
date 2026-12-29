import type { ReactNode } from "react";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import type { HeroesAnswer } from "@/game/heroTypes";
import { heroClassIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import type { ListTab } from "@/game/NothingFound";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { countOf } from "@/parts/countOf";
import { Filtered } from "@/parts/Filtered";
import { SearchBox } from "@/parts/Toolbar";
import { iconWith } from "./HeroFilters";
import { factionOptions, findSkills, heroesOf, noFaction, skillsOf, type LearnedSkill } from "./skillList";
import { TreeChoice } from "./TreeChoice";

interface SkillFiltersProps {
  answer: HeroesAnswer;
  all: LearnedSkill[];
  /** The chosen ones. Empty: none. */
  faction: string;
  heroClass: string;
  /** Whose skills these are: "Last Lords Defenders". */
  who: string;
  /** Undefined while the skills are on the way. */
  result?: SearchResult<LearnedSkill>;
  tabs: ListTab[];
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** The page with its title and its filters: with a faction and a class it shows a tree. */
export function SkillFilters({ answer, all, faction, heroClass, who, result, tabs, whole, children }: SkillFiltersProps) {
  const { heroes, classes } = answer;
  const { params, go, filterBy } = useAddress();
  const q = params.get("q") ?? "";
  /** Other skills. The one that was open, and whose they were, belong to those before. */
  const choose = (changes: AddressChanges) => filterBy({ hero: null, open: null, ...changes });
  // An open skill that comes back while somebody types would take the keyboard.
  const searchFor = (question: string | null | undefined) => filterBy({ q: question, open: null });

  const amountFor = (faction: string, heroClass: string) => {
    const own = skillsOf(heroesOf(heroes, faction, heroClass), answer);
    return findSkills(all, own, q).found.filter(({ ref }) => own.some((one) => one.ref.key === ref.key)).length;
  };
  const filters = [
    {
      name: "class",
      title: "Class",
      options: classes.map(({ name }) => ({ value: name, name, icon: iconWith(heroClassIcon(name)) })),
      count: (option: string) => amountFor(faction, option),
    },
    {
      name: "faction",
      title: "Faction",
      options: factionOptions(heroes).map(({ value, name }) => ({ value, name, whose: whoseIs(value, name), icon: <Emblem faction={{ key: value }} /> })),
      count: (option: string) => amountFor(option, heroClass),
    },
  ];
  return (
    <Filtered
      // "40 of 171 skills of the Last Lords" would say that these have 171.
      title={result ? countOf(result.found.length, faction ? result.found.length : all.length, "skills") : "Skills"}
      tabs={{ label: "Views of the heroes", tabs, isMenuOnPhone: true }}
      filters={filters}
      others={[{ name: "q", words: q && `“${q}”` }]}
      search={
        <>
          <SearchBox label="Search skills by name or effect" example="Name or effect: Shield" value={q} onChange={searchFor} />
          <MyGameButton />
        </>
      }
      onChange={(changes) => ("q" in changes ? searchFor(changes.q) : choose(changes))}
      onReset={() => choose({ q: null, faction: null, class: null, sort: null })}
      whole={
        <>
          {result && <TreeChoice heroes={heroes} isTree={!!faction && !!heroClass} onChoose={choose} />}
          {whole}
        </>
      }
    >
      {result && (
        <SearchNotes
          result={result}
          inside={`for ${who}`}
          all="skills"
          onShowMore={() => go({ faction: null, class: null, hero: null })}
        />
      )}
      {children}
    </Filtered>
  );
}

const whoseIs = (faction: string, name: string) => (faction === noFaction ? "of no faction" : `of the ${name}`);
