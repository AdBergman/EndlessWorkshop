import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import styles from "./EmptyPlan.module.css";
import { Starting } from "./Starting";

interface EmptyPlanProps {
  /** The keyboard goes there when the last technology is gone. */
  id: string;
  /** What the faction begins with. */
  starting: Technology[];
  /** One of somebody else, which is only to be read. */
  isShared: boolean;
  onOpen: (technology: Named) => void;
}

/** How to begin, in place of a table without rows. */
export function EmptyPlan({ id, starting, isShared, onOpen }: EmptyPlanProps) {
  const { addressWith } = useAddress();
  return (
    <div className={styles.empty}>
      <p id={id} tabIndex={-1}>
        {isShared ? (
          "Nothing is planned here."
        ) : (
          <>
            Nothing planned yet. Add technologies on <Link to={addressWith({ view: null })}>Research</Link>, or begin with a game you played:{" "}
            <Link to="/summary">Summary</Link>.
          </>
        )}
      </p>
      {starting.length > 0 && (
        <p>
          <Starting technologies={starting} onOpen={onOpen} />.
        </p>
      )}
    </div>
  );
}
