import type { Named } from "@/game/named";
import { questOf } from "@/game/technologies/words";
import type { Technology } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";

interface NeedsProps {
  technology: Technology;
  onOpen: (technology: Named) => void;
}

/** What has to come before a technology, and what can no longer come beside it. */
export function Needs({ technology, onOpen }: NeedsProps) {
  const quest = questOf(technology);
  const name = (other: Named) => (
    <button className="link" onClick={() => onOpen(other)}>
      {other.name}
    </button>
  );
  return (
    <>
      {quest && (
        <div>
          {quest.isGiven ? "Reward of the quest" : "Quest"} {quest.source?.from ? <ThingLink thing={quest.source.from} /> : quest.source?.name}
        </div>
      )}
      {technology.requires.map((other) => (
        <div key={other.key}>{name(other)}</div>
      ))}
      {technology.excludes.map((other) => (
        <div key={other.key}>
          <span className="muted">Exclusive with</span> {name(other)}
        </div>
      ))}
    </>
  );
}
