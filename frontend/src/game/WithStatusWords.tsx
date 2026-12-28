import type { ReactNode } from "react";
import { useExtra } from "./load";
import { firstMentions, StatusMentions } from "./statusMentions";
import type { EffectLine, StatusWords } from "./types";

interface WithStatusWordsProps {
  /** Everything that is printed inside, in its order. */
  lines: EffectLine[];
  children: ReactNode;
}

/**
 * A panel in which a status says what it does behind its name, "Vulnerable II (−50% Defense)": on a phone nobody can point at it. Not for
 * the rows of a table.
 */
export function WithStatusWords({ lines, children }: WithStatusWordsProps) {
  const words = useExtra<StatusWords>("/statuses");
  return <StatusMentions value={words ? firstMentions(lines, words) : new Map()}>{children}</StatusMentions>;
}
