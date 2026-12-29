import { useMemo } from "react";
import { textIcon } from "@/game/icons";
import { NoFixedEra } from "@/game/NoFixedEra";
import { ShortPrice } from "@/game/ShortPrice";
import { ThingLink } from "@/game/ThingLink";
import { figures } from "@/game/units/figures";
import { eraOf, inLines, priceAt, priceEra, stepInLine, upgradeInWords, withPaths } from "@/game/units/paths";
import type { Unit } from "@/game/unitTypes";
import { unknown } from "@/game/unitWords";
import { Icon } from "@/parts/Icon";
import { inRem } from "@/parts/inRem";
import styles from "./UnitNumbers.module.css";

/** The units of one faction with the numbers that stand on Units, each form under the one that it comes from. */
export function UnitNumbers({ of, units }: { of: string; units: Unit[] }) {
  const lines = useMemo(() => inLines(withPaths(units)), [units]);
  return (
    <div className={styles.units}>
      <table aria-label={`Units of the ${of}`}>
        <thead>
          <tr>
            <th scope="col">
              <span className="heard">Unit</span>
            </th>
            {figures.map(({ title, icon }) => (
              <th key={title} scope="col" title={title}>
                <Icon src={textIcon(icon)?.src ?? ""} color={textIcon(icon)?.color} />
                <span className="heard">{title}</span>
              </th>
            ))}
            <th scope="col">Era</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((unit) => {
            const before = unit === unit.line ? undefined : unit.path.at(-2);
            const era = eraOf(unit);
            const costs = priceAt(unit, priceEra(unit));
            return (
              <tr key={unit.ref.key} data-first={unit === unit.line || undefined}>
                <th scope="row" style={{ paddingLeft: inRem(stepInLine(unit) * 14) }}>
                  <ThingLink thing={unit.ref} />
                </th>
                {figures.map(({ title, words }) => (
                  <td key={title} className={before && words(before) === words(unit) ? "muted" : undefined}>
                    {words(unit) ?? unknown}
                  </td>
                ))}
                <td>{era === 0 ? "Start" : (era ?? <NoFixedEra />)}</td>
                <td>{costs.length > 0 ? <ShortPrice costs={costs} purpose={upgradeInWords(unit)} /> : unknown}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
