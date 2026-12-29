import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { CodexAnswer } from "@/game/codexTypes";
import { useExtra } from "@/game/load";
import { pagesFound } from "@/game/search/allFound";
import type { ListKind, SearchAnswer } from "@/game/types";
import { Icon } from "@/parts/Icon";
import { contents, rowsHere, type ContentsRow } from "./contents/contents";
import styles from "./CodexNav.module.css";

export interface CodexNavProps {
  /** The name of the list that is open, as the contents have it. */
  here?: string;
  /** What was searched in the whole Codex, and what that has found. */
  found?: { question: string; answer?: SearchAnswer };
  /** Above all of them: the letters of the list that is open, or its chapters. */
  children?: ReactNode;
}

/** The way about in the Codex: every list that it has itself. With a search it is the kinds of what was found, wherever their lists are. */
export function CodexNav({ here, found, children }: CodexNavProps) {
  const all = useExtra<CodexAnswer>("/codex")?.kinds ?? [];
  const counts = new Map((found ? (found.answer?.kinds ?? []) : all).map(({ kind, count }) => [kind, count]));
  const countOf = (kinds: ListKind[] = []) => kinds.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);

  if (found) {
    const { question, answer } = found;
    // The list that is open stays in sight, also when nothing of it has these words.
    const rows = contents.flatMap((group) => group.rows).filter(({ name, kinds }) => kinds && (countOf(kinds) > 0 || name === here));
    const everything = [...counts.values()].reduce((sum, count) => sum + count, answer ? pagesFound(answer).length : 0);
    return (
      <nav aria-label="Categories" className={styles.nav}>
        <ul>
          <Row name="Everything" address={contentsAddress({ q: question })} count={everything} isHere={!here} />
          {rows
            .toSorted((a, b) => countOf(b.kinds) - countOf(a.kinds))
            .map(({ name, icon, kinds }) => (
              <Row key={name} name={name} icon={icon} address={contentsAddress({ q: question, kind: kinds![0] })} count={countOf(kinds)} isHere={name === here} />
            ))}
        </ul>
      </nav>
    );
  }
  return (
    <>
      {children}
      <nav aria-label="Categories" className={styles.nav}>
        <ul>
          <Row name="All contents" address={contentsAddress()} />
        </ul>
        {contents.map((group) => (
          <ul key={group.name} aria-label={group.name}>
            {group.rows.filter(isInTheCodex).map(({ name, icon, address, kinds }) => (
              <Row key={name} name={name} icon={icon} address={address} count={countOf(kinds) || undefined} isHere={name === here} />
            ))}
          </ul>
        ))}
      </nav>
    </>
  );
}

const isInTheCodex = (row: ContentsRow) => rowsHere.includes(row);

interface RowProps extends Pick<ContentsRow, "name" | "address"> {
  icon?: string;
  count?: number;
  isHere?: boolean;
}

const Row = ({ name, address, icon, count, isHere }: RowProps) => (
  <li>
    <Link to={address} aria-current={isHere ? "page" : undefined}>
      {icon && <Icon src={icon} />}
      <span>{name}</span> {count !== undefined && <small>{count}</small>}
    </Link>
  </li>
);
