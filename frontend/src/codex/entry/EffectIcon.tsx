import type { CSSProperties } from "react";
import type { Ref } from "@/game/types";
import { effectIcon } from "../effectIcon";
import styles from "./EffectIcon.module.css";

/** The picture of an ability or a status, in another colour for a bad one. Its name stands beside it, and says it too. */
export function EffectIcon({ thing, isNegative }: { thing: Ref; isNegative?: boolean }) {
  const icon = effectIcon(thing.key);
  if (!icon) return null;
  return <span className={`${styles.icon} ${isNegative ? styles.negative : ""}`} style={{ "--icon": `url(${icon})` } as CSSProperties} />;
}
