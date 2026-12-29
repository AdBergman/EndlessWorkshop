import type { MajorFactionAnswer, TechnologyRow } from "@/game/factionTypes";
import { byEra, TechnologyList } from "./ShortLists";
import { Ways } from "./Ways";
import { oneOfInWords, othersInWords } from "./words";

interface ResearchProps {
  faction: MajorFactionAnswer;
  /** How many other factions there are. */
  others: number;
}

const eraOf = ({ era }: TechnologyRow) => era;

/** The technologies that only this faction has, by Era. */
export const Research = ({ faction, others }: ResearchProps) => (
  <TechnologyList
    isInColumns
    rows={byEra(faction.technologies, eraOf)}
    eraOf={eraOf}
    noteOf={(technology) => <Notes technology={technology} faction={faction} others={others} />}
  />
);

/** How it comes where no Era brings it, what it shuts out, and who else has it. */
function Notes({ technology, faction: { technologies, traits }, others }: ResearchProps & { technology: TechnologyRow }) {
  const { era, forOthers, excludes, sources } = technology;
  const oneOf = oneOfInWords(technology, technologies);
  return (
    <>
      {era === undefined && sources.length > 0 && (
        <small>
          <Ways sources={sources} traits={traits} />
          {oneOf && `: ${oneOf}`}
        </small>
      )}
      {excludes.length > 0 && <small>Exclusive with {excludes.map(({ name }) => name).join(", ")}</small>}
      {forOthers && <small>{othersInWords(forOthers, others)}</small>}
    </>
  );
}
