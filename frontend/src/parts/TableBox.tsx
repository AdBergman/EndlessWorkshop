import { useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import styles from "./TableBox.module.css";
import { useHeldRow } from "./useHeldRow";
import { useListPlace } from "./useListPlace";
import { walkNames } from "./walkNames";

interface TableBoxProps {
  box: RefObject<HTMLDivElement | null>;
  className: string;
  /** What the panel shows. */
  openKey?: string;
  /** See useHeldRow. */
  columnsWidth?: number;
  /** False until the table knows how wide it is and has chosen its columns. The rows are not as high as they will be. */
  isMeasured?: boolean;
  children: ReactNode;
}

/** The box around a table or a tree whose names, marked with data-opens, open the panel. */
export function TableBox({ box, className, openKey, columnsWidth, isMeasured = true, children }: TableBoxProps) {
  /** The name that was pressed, while the keyboard is still at it. */
  const [pressed, setPressed] = useState("");
  const heldRow = useHeldRow(box, columnsWidth);
  const keepPlace = useListPlace(box, isMeasured, heldRow.letGo);
  // Before the name itself hears of it: a second press moves the keyboard into the panel.
  const onPress = (event: MouseEvent) => {
    const target = event.target as Element;
    heldRow.onPress(target);
    const name = target.closest("[data-opens]");
    if (name) setPressed(name.textContent);
  };
  return (
    <div
      ref={box}
      className={className}
      onKeyDown={walkNames}
      onClickCapture={onPress}
      onBlur={() => setPressed("")}
      onScroll={() => {
        heldRow.onScroll();
        keepPlace();
      }}
    >
      {/* It is always there, because only then a change of it is heard. */}
      <p aria-live="polite" className={styles.heard}>
        {openKey && pressed && `${pressed} is open. Enter again goes to the details.`}
      </p>
      {children}
    </div>
  );
}
