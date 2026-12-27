import { Link } from "react-router-dom";
import { priceInWords } from "@/game/price";
import type { Ref, Unit } from "@/game/types";
import { Cell } from "@/parts/DataTable";
import { evolutionPaths, pathFactions } from "./unitList";
import styles from "./EvolutionPaths.module.css";

interface EvolutionPathsProps {
  units: Unit[];
  faction: Ref | undefined;
  factionAddress: (faction: Ref) => string;
  openKey?: string;
  picked: string[];
  onPick: (unit: Unit) => (() => void) | undefined;
  onOpen: (unit: Unit) => void;
}

export function EvolutionPaths(props: EvolutionPathsProps) {
  const { units, faction, factionAddress, openKey, picked, onPick, onOpen } = props;
  const paths = evolutionPaths(units.filter((unit) => faction && unit.faction?.key === faction.key));
  const longest = Math.max(0, ...paths.map((path) => path.length));
  return (
    <section className={styles.paths} aria-label="Evolution paths">
      <nav className={styles.factions} aria-label="Faction of the paths">
        {pathFactions(units).map((other) => (
          <Link key={other.key} to={factionAddress(other)} aria-current={other.key === faction?.key ? "true" : undefined}>
            {other.name}
          </Link>
        ))}
        {faction && <span className="kicker">{paths.length} paths</span>}
      </nav>
      <small>
        Each row traces one evolution. Select a stage to inspect it. Check the last column to compare final forms.
      </small>
      <div className={styles.scroll}>
        <table aria-label={`Evolution paths of ${faction?.name ?? "both factions"}`}>
          <thead>
            <tr>
              {Array.from({ length: longest }, (_, tier) => (
                <th key={tier}>Tier {tier}</th>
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
                        <button onClick={() => onOpen(unit)}>{unit.ref.name}</button>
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
