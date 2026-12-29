import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { unitsOpenedBy } from "@/app/addresses";
import type { Technology, Unlock } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Icon } from "@/parts/Icon";
import styles from "./Facts.module.css";
import { unlockIcon } from "./unlockIcon";
import { inPageOrder, isEvolution, kindInWords, mostUnits } from "./words";

interface UnlocksProps {
  technology: Technology;
  /** For the picture of a unit and the one that becomes it. Undefined while they are on the way. */
  units?: UnitsAnswer;
  /** Its parts that have been said already. */
  without?: unknown[];
}

/** What a technology opens, one fact a line. */
export function Unlocks({ technology, units, without = [] }: UnlocksProps) {
  const unlocks = inPageOrder(technology.unlocks).filter((unlock) => !without.includes(unlock));
  const forms = unlocks.filter(isEvolution);
  const areMany = forms.length > mostUnits;
  const isOut = ({ thing }: Unlock) => units?.units.find(({ ref }) => ref.key === thing?.key)?.evolvesFrom?.name;
  return (
    <>
      {unlocks.map(
        (unlock, index) =>
          !(areMany && isEvolution(unlock)) && (
            <Fact key={index} unlock={unlock} units={units}>
              <span className={styles.kind}>{isEvolution(unlock) && isOut(unlock) ? `out of the ${isOut(unlock)}` : kindInWords(unlock)}</span>
            </Fact>
          ),
      )}
      {areMany && (
        <div className={styles.fact}>
          <div>
            <Link to={unitsOpenedBy(technology.ref)}>{forms.length} units</Link>{" "}
            <span className={styles.kind}>to specialize into</span>
          </div>
        </div>
      )}
    </>
  );
}

interface FactProps {
  unlock: Unlock;
  units?: UnitsAnswer;
  /** Behind its name. */
  children: ReactNode;
}

export function Fact({ unlock, units, children }: FactProps) {
  const icon = unlockIcon(unlock, units);
  return (
    <div className={styles.fact}>
      {icon && <Icon {...icon} />}
      <div>
        {unlock.thing ? <ThingLink thing={unlock.thing} /> : unlock.name} {children}
      </div>
    </div>
  );
}
