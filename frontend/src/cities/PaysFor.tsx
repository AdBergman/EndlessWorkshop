import type { Player } from "@/game/buildings/forPlayer";
import type { Building, CitiesAnswer, Resource } from "@/game/cityTypes";
import { useExtra } from "@/game/load";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";
import { InspectorList } from "@/parts/Inspector";
import { isOwn, payers } from "./resourceList";
import styles from "./CityInspector.module.css";

/** So many of a kind stand open, and the rest is folded. */
const mostOpen = 6;

interface PaysForProps {
  resource: Resource;
  answer: CitiesAnswer;
  /** Districts and improvements. */
  buildings: Building[];
  player: Player;
  onOpen: (thing: Named) => void;
}

/** What is paid with a resource. What the chosen faction can have stands first. */
export function PaysFor({ resource, answer, buildings, player, onOpen }: PaysForProps) {
  // Undefined while nobody knows whose the units are.
  const units = useExtra<UnitsAnswer>("/units")?.units;
  const isPaid = isOwn(player, buildings, units);
  const entry = (thing: Ref) => (
    <li key={thing.key} className={isPaid(thing) ? undefined : "muted"}>
      {thing.kind === "unit" ? (
        <ThingLink thing={thing} />
      ) : (
        // An Extractor is found with what it digs up.
        <button
          className={styles.link}
          onClick={() => onOpen(answer.resources.find(({ extractor }) => extractor?.ref.key === thing.key)?.ref ?? thing)}
        >
          {thing.name}
        </button>
      )}
      <OwnerOf thing={thing} buildings={buildings} units={units} />
    </li>
  );
  return payers.map(({ kind, one, many }) => {
    const all = resource.usedBy.filter((thing) => thing.kind === kind);
    const inOrder = all.toSorted((a, b) => Number(isPaid(b)) - Number(isPaid(a)));
    if (all.length === 0) return null;
    return (
      <div key={kind} className={styles.payers}>
        <h4>
          {all.length} {all.length === 1 ? one : many}
        </h4>
        <InspectorList>{inOrder.slice(0, mostOpen).map(entry)}</InspectorList>
        {all.length > mostOpen && (
          <details className={styles.folded}>
            <summary>{all.length - mostOpen} more</summary>
            <InspectorList>{inOrder.slice(mostOpen).map(entry)}</InspectorList>
          </details>
        )}
      </div>
    );
  });
}

/** Several units have one name, each for its own faction. */
function OwnerOf({ thing, buildings, units }: { thing: Ref; buildings: Building[]; units?: Unit[] }) {
  const owners =
    thing.kind === "unit"
      ? [units?.find((unit) => unit.ref.key === thing.key)?.faction]
      : buildings.find((building) => building.ref.key === thing.key)?.onlyFor;
  const [owner, ...others] = owners ?? [];
  return owner && others.length === 0 && <span className="muted"> · {owner.name}</span>;
}
