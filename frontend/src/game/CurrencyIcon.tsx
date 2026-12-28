import { Icon } from "@/parts/Icon";
import styles from "./Costs.module.css";
import { iconOfThing, textIcon } from "./icons";
import type { Ref } from "./types";

/** What one pays with, beside its name. A resource has a drawing with colours of its own. Nothing where the site has no picture. */
export function CurrencyIcon({ of }: { of: Ref }) {
  const icon = textIcon(iconOfThing(of) ?? "");
  if (!icon) return null;
  return icon.color ? <Icon {...icon} className={styles.icon} /> : <img src={icon.src} alt="" width={22} height={22} className={styles.icon} />;
}
