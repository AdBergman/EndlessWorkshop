import { Icon } from "@/parts/Icon";
import styles from "./Costs.module.css";
import { iconOfThing, textIcon } from "./icons";
import type { Ref } from "./types";

/** What one pays with, beside its name. Nothing where the site has no picture. */
export function CurrencyIcon({ of }: { of: Ref }) {
  const icon = textIcon(iconOfThing(of) ?? "");
  return icon && <Icon {...icon} className={of.key.startsWith("Resource_") ? `${styles.icon} ${styles.drawing}` : styles.icon} />;
}
