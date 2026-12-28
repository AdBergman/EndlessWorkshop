import { Costs } from "@/game/Costs";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { InspectorSection } from "@/parts/Inspector";
import { priceAt, priceEra, recruitingByEra, wholePrice, type PathUnit } from "./paths";
import { ShortEra } from "./values";
import styles from "./PathAndPrice.module.css";

interface PathAndPriceProps {
  unit: PathUnit;
  /** Prices are those of this Era, or of the first one in which the path can begin. */
  era?: number;
  /** What the unit can become. */
  after: Ref[];
  onOpen: (unit: Ref) => void;
  /** Only for a unit that has a place in the tree. */
  onShowTree?: () => void;
}

/** Every step from the base form to a unit, what each costs, and what they cost together. */
export function PathAndPrice({ unit, era: wantedEra, after, onOpen, onShowTree }: PathAndPriceProps) {
  const { path } = unit;
  const era = priceEra(unit, wantedEra);
  return (
    <InspectorSection title="Path and price" note={`in Era ${era}`}>
      <table className={styles.path} aria-label="Path and price">
        <tbody>
          {path.map((form) => (
            <tr key={form.ref.key}>
              <th scope="row">
                {form === unit ? form.ref.name : <button onClick={() => onOpen(form.ref)}>{form.ref.name}</button>}
              </th>
              <td>{form.era && "Era "}<ShortEra unit={form} /></td>
              <td>
                <Costs costs={priceAt(form, era)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {path.length > 1 && (
        <p className={styles.whole}>
          <span>Whole path</span>{" "}
          <span>
            <Costs costs={wholePrice(path, era)} />
          </span>
        </p>
      )}
      <RecruitingByEra unit={path[0]} />
      {(after.length > 0 || onShowTree) && (
        <div className={styles.after}>
          {after.length > 0 && <span className="muted">Specializes into</span>}
          {after.map((form) => (
            <button key={form.key} onClick={() => onOpen(form)}>
              {form.name}
            </button>
          ))}
          {onShowTree && (
            <button className="quiet" onClick={onShowTree}>
              See its tree
            </button>
          )}
        </div>
      )}
    </InspectorSection>
  );
}

/** Recruiting gets dearer with the Eras; specializing does not. */
function RecruitingByEra({ unit }: { unit: PathUnit }) {
  const prices = recruitingByEra(unit);
  const [{ era: myEra = 0 }] = useMyGame();
  if (prices.length < 2) return null;
  return (
    <details className={styles.others}>
      <summary>Recruiting in other Eras</summary>
      <ul>
        {prices.map(({ from, to = Infinity, costs }) => (
          <li key={from}>
            <span className="muted">
              {to === Infinity ? `From Era ${from}` : to > from ? `Era ${from}–${to}` : `Era ${from}`}
              {from <= myEra && myEra <= to && <strong> your Era</strong>}
            </span>
            <span>
              <Costs costs={costs} />
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
