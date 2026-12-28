import { useAddress, type AddressChanges } from "@/app/useAddress";
import type { Hero, HeroClass } from "@/game/heroTypes";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./SkillFilters.module.css";
import { factionOptions, heroesOf, type LearnedSkill } from "./skillList";
import { counted } from "./words";

interface SkillFiltersProps {
  heroes: Hero[];
  classes: HeroClass[];
  /** The chosen ones. Empty: none. */
  faction: string;
  heroClass: string;
  /** Whose skills these are: "Last Lords Defenders". */
  who: string;
  /** How many skills there are. */
  all: number;
  /** Undefined while the skills are on the way. */
  result?: SearchResult<LearnedSkill>;
}

/** The faction, and its classes as buttons: with both of them the page shows a tree. */
export function SkillFilters({ heroes, classes, faction, heroClass, who, all, result }: SkillFiltersProps) {
  const { params, go, adjust } = useAddress();
  const onPhone = useMedia(phone);
  const factions = factionOptions(heroes);
  /** Other skills. The one that was open, and whose they were, belong to those before. */
  const choose = (changes: AddressChanges) => adjust({ hero: null, open: null, ...changes });
  const classButtons = (
    <div role="group" aria-label="Class" className={styles.classes}>
      {classes
        .filter(({ name }) => heroesOf(heroes, faction, name).length > 0)
        .map(({ name }) => (
          <button key={name} aria-pressed={name === heroClass} onClick={() => choose({ class: name === heroClass ? null : name })}>
            {name}
          </button>
        ))}
    </div>
  );
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search skills and what they do"
            placeholder="Names and what they do: Shield"
            value={params.get("q") ?? ""}
            // An open skill that comes back while somebody types would take the keyboard.
            onChange={(q) => adjust({ q, open: null })}
          />
        }
        choices={
          <>
            <Choice label="Faction" all="All factions" options={factions} value={faction} onChange={(key) => choose({ faction: key })} />
            {!onPhone && classButtons}
          </>
        }
        filters={[{ name: "faction", words: factions.find(({ value }) => value === faction)?.name }]}
        onRemove={(name) => choose({ [name]: null })}
        onReset={() => choose({ q: null, faction: null, class: null })}
        count={result && `${result.found.length} of ${counted(all, "skill")}`}
      >
        <MyGameButton />
      </FilterLine>
      {onPhone && classButtons}
      {result && (
        <SearchNotes
          // A skill says itself what it does.
          result={{ ...result, foundIn: [] }}
          inside={`for ${who}`}
          all="skills"
          onShowMore={() => go({ faction: null, class: null, hero: null })}
          onNarrow={() => undefined}
        />
      )}
    </>
  );
}
