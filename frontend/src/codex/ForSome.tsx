import type { ReactNode } from "react";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { Fold } from "@/parts/HowItWorks";
import styles from "./Paths.module.css";

interface ForSomeProps {
  title: string;
  /** Whoever plays one of them finds it open. */
  factions: Ref[];
  children: ReactNode;
}

/** What only a few factions have to know. */
export function ForSome({ title, factions, children }: ForSomeProps) {
  const [{ faction: mine }] = useMyGame();
  const isMine = factions.some(({ key }) => key === mine?.key);
  return (
    <div className={styles.forSome}>
      <Fold key={`${isMine}`} title={title} startsOpen={isMine}>
        <div>{children}</div>
      </Fold>
    </div>
  );
}
