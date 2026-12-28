import type { ComponentProps, ReactNode } from "react";
import { Filtered } from "@/parts/Filtered";
import { intoNames } from "@/parts/walkNames";
import { CodexNav, type CodexNavProps } from "./CodexNav";
import styles from "./CodexFrame.module.css";

interface CodexFrameProps extends Omit<ComponentProps<typeof Filtered>, "nav" | "inLine" | "tabs" | "search"> {
  /** Not on the front, which is the way about itself. */
  nav?: CodexNavProps;
  /** A SearchBox. It stays in view: searching is what most come for. A page to read has none. */
  box?: ReactNode;
  /** How much there is, or was found. Behind the box, or that would move with every letter. */
  count?: string;
}

/** Around every list of the Codex: the title, the search, and at the left the way to the other lists. */
export const CodexFrame = ({ nav, box, count, children, ...rest }: CodexFrameProps) => (
  <div onKeyDown={intoNames}>
    <Filtered
      {...rest}
      nav={nav && { name: "Kinds", content: <CodexNav {...nav} /> }}
      inLine={
        box && (
          <div className={styles.search}>
            {box}
            <p role="status">{count}</p>
          </div>
        )
      }
    >
      {children}
    </Filtered>
  </div>
);
