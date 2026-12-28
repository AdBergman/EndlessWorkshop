import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { CodexAnswer } from "@/game/codexTypes";
import { allOfKind } from "@/game/kinds";
import { useExtra } from "@/game/load";
import { ThingLink } from "@/game/ThingLink";
import type { ListKind } from "@/game/types";
import { phone, useMedia } from "@/parts/useMedia";
import { contents, moreKinds, type ContentsRow } from "./contents";
import styles from "./Front.module.css";

/** Names, a word that is no name, and a word that the game explains. */
const examples = ["Slowed II", "Guard", "stunning", "Approval"];

/** Everything that the site knows, by what a player would look for. The rows are there at once, and their numbers come a moment later. */
export function Front() {
  const { kinds = [], startWith = [] } = useExtra<CodexAnswer>("/codex") ?? {};
  const counts = new Map(kinds.map(({ kind, count }) => [kind, count]));
  const countOf = (of: ListKind[]) => of.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0) || undefined;
  return (
    <div className={styles.front}>
      <p className={styles.examples}>
        <span className="muted">For example</span>
        {examples.map((q) => (
          <Link key={q} to={contentsAddress({ q })}>
            {q}
          </Link>
        ))}
      </p>
      <p className={styles.icons}>
        An icon on your Unit? <Link to="/codex?view=effects&show=icons">See all icons</Link>
      </p>
      <div className={styles.groups}>
        {contents.map(({ name, rows }) => (
          <section key={name} aria-label={name}>
            <h2>{name}</h2>
            <ul>
              {rows.map((row) => (
                <Row key={row.name} row={row} count={row.kinds && countOf(row.kinds)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {startWith.length > 0 && (
        <section aria-label="Words to start with">
          <h2>Words to start with</h2>
          <ul className={styles.words}>
            {startWith.map((word) => (
              <li key={word.key}>
                <ThingLink thing={word} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className={styles.more}>
        <span className="muted">More kinds:</span>{" "}
        {moreKinds.map((kind, index) => (
          <span key={kind}>
            {index > 0 && " · "}
            <Link to={contentsAddress({ kind })}>{allOfKind(kind)}</Link> <span className="muted">{countOf([kind])}</span>
          </span>
        ))}
      </p>
    </div>
  );
}

function Row({ row: { name, short = name, address, icon }, count }: { row: ContentsRow; count?: number }) {
  const onPhone = useMedia(phone);
  return (
    <li>
      <Link to={address}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={icon} />
        </svg>
        <span>{onPhone ? short : name}</span>{" "}
        {count && <strong>{count}</strong>}
      </Link>
    </li>
  );
}
