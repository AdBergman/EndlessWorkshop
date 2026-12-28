import type { MajorFactionAnswer } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { Names } from "./Names";
import { Heading } from "./Part";
import type { Part } from "./parts";
import styles from "./CannotHave.module.css";
import rows from "./rows.module.css";

interface CannotHaveProps {
  heading: Omit<Part, "content">;
  cannotHave: MajorFactionAnswer["cannotHave"];
}

/** So many are named before it is opened. */
const named = 4;

/** What most factions can have and this one cannot. */
export function CannotHave({ heading, cannotHave }: CannotHaveProps) {
  const { count, technologies, buildings, openedByPeoples } = cannotHave;
  if (count + openedByPeoples.length === 0) {
    return (
      <p className={styles.box}>
        <strong>Closed to them:</strong> no technology or building that most others have.
      </p>
    );
  }
  const names = [...buildings, ...technologies].map(({ name }) => name);
  return (
    <details className={styles.box}>
      <summary>
        <Heading part={heading} /> of the technologies and buildings that most factions have: {names.slice(0, named).join(", ")}
        {names.length > named && ` and ${names.length - named} more`}
        {openedByPeoples.length > 0 && (
          <small>No other people lives in their City, so the {openedByPeoples.length} improvements that peoples open stay closed.</small>
        )}
      </summary>
      <dl className={rows.rows}>
        <Closed name="Technologies" things={technologies} />
        <Closed name="Buildings" things={buildings} />
        <Closed name="Opened by other peoples" things={openedByPeoples} />
      </dl>
    </details>
  );
}

function Closed({ name, things }: { name: string; things: Ref[] }) {
  if (things.length === 0) return null;
  return (
    <div>
      <dt>
        {name} <span className="muted">{things.length}</span>
      </dt>
      <dd>
        <Names things={things} />
      </dd>
    </div>
  );
}
