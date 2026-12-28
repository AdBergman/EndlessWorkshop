import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { keepForReload, keptBefore } from "@/parts/forReload";

/** The folds that are open, each with its address. They are here until the window is closed. */
const opened = new Set(keptBefore<string[]>("folds"));
keepForReload("folds", () => [...opened]);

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
