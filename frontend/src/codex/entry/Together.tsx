import type { ThingAnswer } from "@/game/codexTypes";
import { NamesInLine } from "@/game/NamesByKind";
import { Part } from "./Part";
import styles from "./Entry.module.css";

/** Which statuses of a battle do nothing beside each other. */
export function Together({ thing: { status, takesTheEffectOf = [] } }: { thing: ThingAnswer }) {
  const rows = [
    { words: "No effect while the Unit has", others: status?.noEffectWhile ?? [] },
    { words: "Takes away the effect of", others: takesTheEffectOf },
  ].filter(({ others }) => others.length > 0);
  if (rows.length === 0) return null;
  return (
    <Part title="Together with others">
      <dl className={styles.together}>
        {rows.map(({ words, others }) => (
          <div key={words}>
            <dt>{words}</dt>
            <dd>
              <NamesInLine things={others.map((ref) => ({ ref }))} />
            </dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
