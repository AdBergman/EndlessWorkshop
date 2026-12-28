import type { CSSProperties } from "react";
import styles from "./Icon.module.css";

export interface IconProps {
  /** An svg of the game. */
  src: string;
  /** Without one it has that of the words around it. */
  color?: string;
  /** It is a drawing with colours of its own. */
  isColoured?: boolean;
  className?: string;
}

/** A picture of the game, beside the words that say what it is. */
export function Icon({ src, color, isColoured, className = "" }: IconProps) {
  if (isColoured) return <img src={src} alt="" className={`${styles.size} ${className}`} />;
  return <i aria-hidden="true" className={`${styles.size} ${styles.icon} ${className}`} style={{ "--icon": `url("${src}")`, color } as CSSProperties} />;
}
