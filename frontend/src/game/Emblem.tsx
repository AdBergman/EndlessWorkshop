import { Icon } from "@/parts/Icon";
import styles from "./Emblem.module.css";
import { emblemOf } from "./emblems";

interface EmblemProps {
  faction: { key: string } | undefined;
  /** What it means, where no words beside it say it: "Only Aspects". */
  says?: string;
}

/** The emblem of a faction in its colour. Nothing where the site has no picture of it: its name, or what it says, stands alone. */
export function Emblem({ faction, says }: EmblemProps) {
  const icon = emblemOf(faction);
  if (!icon) return says && <small>{says}</small>;
  const emblem = <Icon {...icon} className={styles.emblem} />;
  return says ? (
    <span role="img" aria-label={says} title={says}>
      {emblem}
    </span>
  ) : (
    emblem
  );
}
