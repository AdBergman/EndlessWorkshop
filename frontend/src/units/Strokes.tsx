import type { CSSProperties } from "react";
import type { Stroke } from "@/game/units/paths";
import styles from "./Strokes.module.css";

/** The upgrade line beside a name, one stroke for each step. It needs a place with a position of its own around it, and --tone. */
export const Strokes = ({ strokes }: { strokes: Stroke[] }) =>
  strokes.map(
    (stroke, step) =>
      stroke !== "none" && (
        <i key={step} aria-hidden="true" className={`${styles.stroke} ${styles[stroke]}`} style={{ "--at": step } as CSSProperties} />
      ),
  );
