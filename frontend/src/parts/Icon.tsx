import type { CSSProperties } from "react";
import styles from "./Icon.module.css";

interface IconProps {
  /** An svg of the game. */
  src: string;
  /** Without one it has that of the words around it. */
  color?: string;
  className?: string;
}

/** A picture of the game in one colour, beside the words that say what it is. */
export function Icon({ src, color, className = "" }: IconProps) {
  return <i aria-hidden="true" className={`${styles.icon} ${className}`} style={{ "--icon": `url("${src}")`, color } as CSSProperties} />;
}
