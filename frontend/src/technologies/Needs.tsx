import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import { questOf } from "./words";

interface NeedsProps {
  technology: Technology;
  /** The keys of those that need no word here, or that a warning beside it names. */
  without?: string[];
  onOpen: (technology: Named) => void;
}

/** What has to come before a technology, and what can no longer come beside it. */
export function Needs({ technology, without = [], onOpen }: NeedsProps) {
  const quest = questOf(technology);
  const name = (other: Named) => (
    <button className="link" onClick={() => onOpen(other)}>
      {other.name}
    </button>
  );
  const others = (some: Technology["requires"]) => some.filter(({ key }) => !without.includes(key));
  return (
    <>
      {quest && (
        <div>
          The quest {quest.source?.from ? <ThingLink thing={quest.source.from} /> : quest.source?.name}
          {quest.isGiven && " gives it finished"}
        </div>
      )}
      {others(technology.requires).map((other) => (
        <div key={other.key}>{name(other)}</div>
      ))}
      {others(technology.excludes).map((other) => (
        <div key={other.key}>
          <span className="muted">Not with</span> {name(other)}
        </div>
      ))}
    </>
  );
}
