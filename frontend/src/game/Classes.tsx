import { Icon } from "@/parts/Icon";
import type { Against } from "./against";
import styles from "./Classes.module.css";
import { heroIcon, unitClassIcon } from "./icons";
import { listed } from "./listed";
import type { Ref } from "./types";

/** The classes that one is good or weak against, by how much. */
export function Classes({ of, says }: { of: Against[]; says: string }) {
  if (of.length === 0) return "No class in particular";
  return [...new Set(of.map(({ percent }) => percent))].map((percent) => {
    const classes = of.filter((one) => one.percent === percent).flatMap((one) => (one.classes.length > 0 ? one.classes : undefined));
    return (
      <div key={percent}>
        {listed(classes.map((one) => <OneClass of={one} />))}
        <div className="muted">
          {percent}% {says}
        </div>
      </div>
    );
  });
}

/** Without a class it is about Heroes. */
export const OneClass = ({ of }: { of?: Ref }) => (
  <span className={styles.one}>
    <Icon src={(of ? unitClassIcon(of.key) : heroIcon) ?? ""} /> {of?.name ?? "Heroes"}
  </span>
);
