import { useRef, type CSSProperties } from "react";
import { Costs } from "@/game/Costs";
import { FactionDot } from "@/game/FactionDot";
import { unitClassIcon } from "@/game/icons";
import type { Ref } from "@/game/types";
import { stepInWords } from "@/game/unitWords";
import { TableBox } from "@/parts/TableBox";
import { phone, useMedia } from "@/parts/useMedia";
import { eraOf, formsOf, priceAt, priceEra, wholePrice, type FactionTree, type PathUnit } from "./paths";
import { ShortEra } from "./values";
import styles from "./SpecializationTree.module.css";

interface SpecializationTreeProps {
  trees: FactionTree[];
  /** What passes the filters. The other forms are muted. */
  passing: PathUnit[];
  /** The Era of the filters. */
  era?: number;
  openKey?: string;
  picked: string[];
  /** Undefined for a unit that cannot be picked, because the comparison is full. */
  onPick: (unit: PathUnit) => (() => void) | undefined;
  onOpen: (unit: Ref) => void;
}

/** What every base form can become: a table for each faction, in which each form stands once. */
export function SpecializationTree(props: SpecializationTreeProps) {
  const { trees, passing, era, openKey } = props;
  const isMuted = (unit: PathUnit) => !passing.includes(unit);
  const muted = trees.flatMap(formsOf).filter(isMuted);
  const isTooLate = (unit: PathUnit) => era !== undefined && (eraOf(unit) ?? 0) > era;
  const box = useRef<HTMLDivElement>(null);
  const onPhone = useMedia(phone);

  return (
    <TableBox box={box} className={styles.box} openKey={openKey}>
      {muted.length > 0 && <small>Muted: {muted.every(isTooLate) ? `not by Era ${era}` : "outside the filters"}</small>}
      {trees.map(({ faction, steps, rows }) => (
        <section key={faction?.key ?? ""}>
          <h2>
            {faction && <FactionDot faction={faction} />}
            {faction?.name ?? "No faction"} <span className="muted">{amountIn(formsOf({ faction, steps, rows }), isMuted)}</span>
          </h2>
          {/* The roles are written out because a table that is laid out as blocks loses its own. */}
          <table role="table" aria-label={`Specialization Tree of ${faction?.name ?? "units without a faction"}`}>
            {/* On a phone the lines show the step by their place. */}
            <thead role="rowgroup" className={onPhone ? "heard" : undefined}>
              <tr role="row">
                {Array.from({ length: steps }, (_, step) => (
                  <th key={step} role="columnheader">
                    {stepInWords(step)}
                  </th>
                ))}
                <th role="columnheader">Whole path</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map(({ forms, last }) => (
                <tr key={last.ref.key} role="row">
                  {forms.map(({ unit, ends }) => (
                    <td
                      key={unit.ref.key}
                      role="cell"
                      rowSpan={ends}
                      aria-rowspan={ends}
                      aria-current={unit.ref.key === openKey || undefined}
                      className={muted.includes(unit) ? styles.muted : undefined}
                      style={{ "--step": unit.path.length - 1 } as CSSProperties}
                    >
                      <Form {...props} unit={unit} />
                    </td>
                  ))}
                  {last.path.length < steps && <td role="cell" className={styles.gap} colSpan={steps - last.path.length} />}
                  <td role="cell" className={`${styles.whole} ${muted.includes(last) ? styles.muted : ""}`}>
                    <span>Whole path </span>
                    <Costs costs={wholePrice(last.path, priceEra(last, era))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </TableBox>
  );
}

function amountIn(forms: PathUnit[], isMuted: (unit: PathUnit) => boolean): string {
  const passing = forms.filter((unit) => !isMuted(unit)).length;
  return passing < forms.length ? `${passing} of ${forms.length}` : String(passing);
}

type FormProps = Pick<SpecializationTreeProps, "era" | "picked" | "onPick" | "onOpen"> & { unit: PathUnit };

function Form({ unit, era, picked, onPick, onOpen }: FormProps) {
  const pick = onPick(unit);
  return (
    <div className={styles.form}>
      {/* The label is what a finger can hit. */}
      <label>
        <input
          type="checkbox"
          aria-label={`Compare ${unit.ref.name} ${unit.faction?.name ?? ""}`.trim()}
          checked={picked.includes(unit.ref.key)}
          disabled={!pick}
          onChange={pick}
        />
      </label>
      <img src={unitClassIcon(unit.unitClass.key)} alt={unit.unitClass.name} title={unit.unitClass.name} />
      <div>
        <button data-opens onClick={() => onOpen(unit.ref)}>{unit.ref.name}</button>
        <small>
          {unit.era && "Era "}
          <ShortEra unit={unit} /> · <Costs costs={priceAt(unit, priceEra(unit, era))} />
        </small>
      </div>
    </div>
  );
}
