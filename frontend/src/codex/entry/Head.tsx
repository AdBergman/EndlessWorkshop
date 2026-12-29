import { titleId } from "@/app/place";
import type { ThingAnswer } from "@/game/codexTypes";
import { Emblem } from "@/game/Emblem";
import { ThingLink } from "@/game/ThingLink";
import { Icon } from "@/parts/Icon";
import { thingIcon } from "../thingIcon";
import { kindLine } from "./words";
import styles from "./Head.module.css";

/** Its picture, its name, and what it is. All but the name and the kind can come later. */
export function Head({ thing }: { thing: ThingAnswer }) {
  const { ref, faction, councilor, alsoCalled } = thing;
  const icon = thingIcon(ref.key);
  return (
    <header className={styles.head}>
      {icon && <Icon src={icon} className={styles.icon} />}
      <div>
        <h1 id={titleId} tabIndex={-1}>
          {ref.name}
        </h1>
        <p className="muted">{kindLine(thing)}</p>
        {alsoCalled && <p className="muted">{alsoCalled}</p>}
        {councilor && <p className="muted">{councilor}</p>}
        {faction && (
          <p>
            <Emblem faction={faction} />
            <ThingLink thing={faction} />
          </p>
        )}
      </div>
    </header>
  );
}
