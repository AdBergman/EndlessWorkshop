import type { Cause } from "@/game/codexTypes";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import { NamesByKind } from "./NamesByKind";
import { howItComes, onlyWhen } from "./words";
import styles from "./rows.module.css";

interface CausesProps {
  causes: Cause[];
  /** How long the status itself says it stays. Only another time is worth a word. */
  turns?: number;
  /** "from" for what takes a status away. */
  how?: "on" | "from";
}

const isAbility = ({ by }: Cause) => by.kind === "ability";

/** What a Unit has is met most often. An ability that nobody is known to have comes last. */
const rank = ({ who }: Cause) => (!who ? 2 : who.some(({ kind }) => kind === "unit") ? 0 : 1);

/** What brings something. An ability has a row of its own, with everybody who has it; of the others the names are enough. */
export function Causes({ causes, turns, how }: CausesProps) {
  const others = causes.filter((cause) => !isAbility(cause));
  return (
    <>
      <ul className={styles.rows}>
        {causes
          .filter(isAbility)
          .toSorted((a, b) => rank(a) - rank(b))
          .map((cause, index) => (
            <li key={index}>
              <div>
                <ThingLink thing={cause.by} />
                <small>{howItComes(cause, how)}</small>
              </div>
              <Who {...cause} />
            </li>
          ))}
      </ul>
      {others.length > 0 && (
        <div className={styles.others}>
          <NamesByKind things={others.map((cause) => ({ ref: cause.by, note: onlyWhen(cause, turns) }))} />
          {others.some(({ answer }) => answer) && <p className={styles.quotes}>In quotes: the answer that brings it.</p>}
        </div>
      )}
    </>
  );
}

function Who({ by, who }: Cause) {
  if (who) return <NamesByKind things={who.map((ref) => ({ ref }))} of={by.name} />;
  return (
    <p className="muted">
      Who has it: <NotKnown />
    </p>
  );
}
