import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import { pictureOf, signOf } from "./pictures";
import styles from "./TechnologyName.module.css";

interface TechnologyNameProps {
  technology: Technology;
  /** Shows the colour of a faction that alone has it. */
  dot: boolean;
  onOpen: (technology: Named) => void;
}

/** The name in a row after its picture, or the sign of its field where the site has none. */
export function TechnologyName({ technology, dot, onOpen }: TechnologyNameProps) {
  const picture = pictureOf(technology.ref);
  const sign = signOf(technology.field);
  return (
    <div className={styles.its} data-hangs>
      {picture ? (
        <img src={picture} alt="" width={36} height={36} loading="lazy" className={styles.picture} />
      ) : (
        sign && <img src={sign} alt="" width={22} height={22} loading="lazy" className={styles.sign} />
      )}
      <div>
        <NameAndDot thing={technology} dot={dot} onOpen={onOpen} />
      </div>
    </div>
  );
}
