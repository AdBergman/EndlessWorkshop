import type { FactionAction } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { actionPrice, turns } from "@/game/words";
import part from "./Part.module.css";
import tables from "./table.module.css";
import { actionNumber } from "./words";
import styles from "./Actions.module.css";

/** Actions whose price does not hang on a stance. */
export function Actions({ actions }: { actions: FactionAction[] }) {
  return (
    <>
      <p className={part.lead}>The price is paid each time.</p>
      <table className={`${tables.table} ${styles.table}`}>
        <thead>
          <tr>
            <th scope="col">Action</th>
            <th scope="col">Price</th>
            <th scope="col">Again after</th>
          </tr>
        </thead>
        <tbody>
          {actions.map((action) => (
            <tr key={action.ref.key}>
              <ActionHead action={action} />
              <td>
                <strong>{actionPrice(action)}</strong>
              </td>
              <td className={styles.wait}>{action.cooldown ? turns(action.cooldown) : <span className="muted">No wait</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

interface ActionHeadProps {
  action: FactionAction;
  note?: string;
  /** What a reader has chosen so many of. */
  counted?: string;
  count?: number;
}

/** The name, the game's text and the numbers that it leaves out, the first cell of a row. */
export function ActionHead({ action: { ref, text, numbers }, note, counted, count }: ActionHeadProps) {
  return (
    <th scope="row">
      <strong>{ref.name}</strong>
      <p>
        <GameText text={text} />
      </p>
      {numbers.length > 0 && <p>{numbers.map((number) => actionNumber(number, counted, count)).join(" · ")}</p>}
      {note && <small>{note}</small>}
    </th>
  );
}
