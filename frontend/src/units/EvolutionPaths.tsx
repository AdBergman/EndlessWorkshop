import { Link } from "react-router-dom";
import { priceInWords } from "@/game/price";
import type { Ref } from "@/game/types";
import type { Unit } from "@/game/unitTypes";
import { Cell } from "@/parts/DataTable";
import { evolutionPaths, pathFactions } from "./unitList";
import { stepInWords } from "./words";
import styles from "./EvolutionPaths.module.css";

interface EvolutionPathsProps {
  units: Unit[];
  faction: Ref | undefined;
  factionAddress: (faction: Ref) => string;
  openKey?: string;
  picked: string[];
  onPick: (unit: Unit) => (() => void) | undefined;
  onOpen: (unit: Ref) => void;
}

export function EvolutionPaths(props: EvolutionPathsProps) {
  const { units, faction, factionAddress, openKey, picked, onPick, onOpen } = props;
  const paths = evolutionPaths(units.filter((unit) => faction && unit.faction?.key === faction.key));
  const longest = Math.max(0, ...paths.map((path) => path.length));
  return (
    <section className={styles.paths} aria-label="Specialization Tree">
      <nav className={styles.factions} aria-label="Faction of the paths">
        {pathFactions(units).map((other) => (
          <Link key={other.key} to={factionAddress(other)} aria-current={other.key === faction?.key ? "true" : undefined}>
            {other.name}
          </Link>
        ))}
        {faction && <span className="kicker">{paths.length} paths</span>}
      </nav>
      <small>
        Each row is one way from the base form to a last form. Open a name for details. Tick last forms to compare them.
      </small>
      <div className={styles.scroll}>
        <table aria-label={`Specialization Tree of ${faction?.name ?? "both factions"}`}>
          <thead>
            <tr>
              {Array.from({ length: longest }, (_, tier) => (
                <th key={tier}>{stepInWords(tier)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paths.map((path) => (
              <tr key={path.at(-1)?.ref.key}>
                {path.map((unit, tier) => (
                  <Cell
                    key={unit.ref.key}
                    first={tier === 0}
                    className={unit.ref.key === openKey ? styles.open : undefined}
                  >
                    <div className={styles.stage}>
                      {unit === path.at(-1) && (
                        <input
                          type="checkbox"
                          aria-label={`Compare final form ${unit.ref.name}`}
                          checked={picked.includes(unit.ref.key)}
                          disabled={!onPick(unit)}
                          onChange={onPick(unit)}
                        />
                      )}
                      <div>
                        <button onClick={() => onOpen(unit.ref)}>{unit.ref.name}</button>
                        <small>{priceInWords(unit.costs.filter((cost) => cost.purpose === "upgrade"))}</small>
                      </div>
                    </div>
                  </Cell>
                ))}
                {path.length < longest && <td colSpan={longest - path.length} />}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>The price under a name is for that one step.</small>
    </section>
  );
}
