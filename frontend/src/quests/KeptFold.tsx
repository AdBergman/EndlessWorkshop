import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

/** The folds that are open, each with its address. They are here until the site is closed. */
const opened = new Set<string>();

interface KeptFoldProps {
  /** Not twice on one page. */
  id: string;
  title: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Who goes on from a fold and comes back finds it open. */
export function KeptFold({ id, title, className, children }: KeptFoldProps) {
  const { pathname, search } = useLocation();
  const name = `${pathname}${search} ${id}`;
  return (
    <details
      className={className}
      open={opened.has(name)}
      onToggle={({ currentTarget }) => (currentTarget.open ? opened.add(name) : opened.delete(name))}
    >
      <summary>{title}</summary>
      {children}
    </details>
  );
}
