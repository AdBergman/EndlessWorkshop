import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { CodexAnswer } from "@/game/codexTypes";
import { useExtra } from "@/game/load";
import { ThingLink } from "@/game/ThingLink";
import type { ListKind } from "@/game/types";
import { Icon } from "@/parts/Icon";
import { contents } from "./contents";
import styles from "./Front.module.css";

/** Names, a word that is no name, and a word that the game explains. */
const examples = ["Slowed II", "Guard", "stunning", "Approval"];

/** Everything that the site knows, by what a player would look for. The rows are there at once, and their numbers come a moment later. */
export function Front() {
  const { kinds = [], startWith = [] } = useExtra<CodexAnswer>("/codex") ?? {};
  const counts = new Map(kinds.map(({ kind, count }) => [kind, count]));
  const countOf = (of: ListKind[] = []) => of.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0) || undefined;
  return (
    <div className={styles.front}>
      <p className={styles.examples}>
        <span>
          Try{" "}
          {examples.map((q, index) => (
            <span key={q}>
              {index > 0 && (index === examples.length - 1 ? " or " : ", ")}
              <Link to={contentsAddress({ q })}>{q}</Link>
            </span>
          ))}
          .
        </span>{" "}
        <span>
          An icon on your Unit? Here are <Link to="/codex?view=effects&show=icons">all icons</Link>.
        </span>
      </p>
      <div className={styles.groups}>
        {contents.map(({ name, rows }) => (
          <section key={name} aria-label={name}>
            <h2>{name}</h2>
            <ul>
              {rows.map((row) => (
                <li key={row.name}>
                  <Link to={row.address}>
                    <Icon src={row.icon} />
                    <strong>{row.name}</strong> {row.note && <small>{row.note}</small>} <b>{countOf(row.kinds)}</b>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {startWith.length > 0 && (
        <section aria-label="Words to start with" className={styles.words}>
          <h2>Words to start with</h2>
          <ul>
            {startWith.map((word) => (
              <li key={word.key}>
                <ThingLink thing={word} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
