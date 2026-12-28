import { InspectorSection } from "@/parts/Inspector";
import { GameText } from "./GameText";
import type { Text } from "./types";
import styles from "./Lore.module.css";

/** The section of the inspector with what the game tells about a thing. */
export function Lore({ text }: { text?: Text }) {
  if (!text) return null;
  return (
    <InspectorSection title="Lore">
      <p className={styles.lore}>
        <GameText text={text} />
      </p>
    </InspectorSection>
  );
}
