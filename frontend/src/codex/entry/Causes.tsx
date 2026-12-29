import type { Cause, StatusFacts } from "@/game/codexTypes";
import { ThingLink } from "@/game/ThingLink";
import { NamesByKind } from "@/game/NamesByKind";
import { endByRule } from "./ends";
import { howItComes, onlyWhen, whyNobodyHasIt } from "./words";
import styles from "./rows.module.css";

interface CausesProps {
  causes: Cause[];
  /** Of a status: what it says itself. */
  status?: StatusFacts;
  /** "from" for what takes a status away. */
  how?: "on" | "from";
}

const isAbility = ({ by }: Cause) => by.kind === "ability";

/** What a Unit has is met most often. An ability that nobody is known to have comes last. */
const rank = ({ who }: Cause) => (!who ? 2 : who.some(({ kind }) => kind === "unit") ? 0 : 1);

/** What brings something. An ability has a row of its own, with everybody who has it; of the others the names are enough. */
export function Causes({ causes, status, how }: CausesProps) {
  const others = causes.filter((cause) => !isAbility(cause));
  // Whoever takes a bad status away does it for a friend.
  const isAgainst = status && status.good === (how === "from");
  // Then the sentence above says when, of all of them.
  const isSaid = status && endByRule(status);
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
                <small>{howItComes(isSaid ? { ...cause, lasts: undefined } : cause, isAgainst, how)}</small>
              </div>
              <Who {...cause} />
            </li>
          ))}
      </ul>
      {others.length > 0 && (
        <div className={styles.others}>
          <NamesByKind things={others.map((cause) => ({ ref: cause.by, note: onlyWhen(cause, status) }))} />
          {others.some(({ answer }) => answer) && <p className={styles.quotes}>In quotes: the answer that brings it.</p>}
        </div>
      )}
    </>
  );
}

function Who({ by, who, origin, ruleOfBattle }: Cause) {
  if (who) return <NamesByKind things={who.map((ref) => ({ ref }))} of={by.name} />;
  if (ruleOfBattle) return <p>A rule of battle: every Unit has it.</p>;
  return origin ? <p className="muted">{whyNobodyHasIt(origin)}</p> : null;
}
