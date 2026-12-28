import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { EmpireLabel } from "./EmpireLabel";
import type { EmpireName } from "./empires";
import type { TechnologyRow } from "./researched";
import styles from "./ReportPage.module.css";

interface InThisGameProps {
  /** Undefined when nobody researched it. */
  row?: TechnologyRow;
  names: Map<number, EmpireName>;
  /** Those of whom the report says what they researched. */
  order: [number, EmpireName][];
}

/** When each empire had a technology, whoever was first at the top. */
export function InThisGame({ row, names, order }: InThisGameProps) {
  const had = row?.entries ?? [];
  const never = order.filter(([index]) => !had.some(({ empire }) => empire === index));
  return (
    <InspectorSection title="In this game">
      {had.length === 0 ? (
        <p>Nobody researched it.</p>
      ) : (
        <InspectorList>
          {had.map(({ id, empire, turn }) => (
            <li key={id} className={styles.when}>
              <EmpireLabel empire={names.get(empire)!} />
              <span>turn {turn}</span>
            </li>
          ))}
          {never.map(([index, name]) => (
            <li key={index} className={styles.when}>
              <EmpireLabel empire={name} />
              <span className="muted">never</span>
            </li>
          ))}
        </InspectorList>
      )}
    </InspectorSection>
  );
}
