import type { FactionAction } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { priceInWords, turns } from "./words";
import styles from "./Actions.module.css";

/** Actions whose price does not hang on a stance. */
export function Actions({ actions }: { actions: FactionAction[] }) {
  return (
    <>
      <p className={styles.lead}>The price is paid each time.</p>
      <table className={styles.table}>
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
                <strong>{priceInWords(action)}</strong>
              </td>
              <td className={styles.wait}>{action.cooldown ? turns(action.cooldown) : <span className="muted">No wait</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** The name and the game's text, the first cell of a row. */
export function ActionHead({ action: { ref, text }, note }: { action: FactionAction; note?: string }) {
  return (
    <th scope="row">
      <strong>{ref.name}</strong>
      <p>
        <GameText text={text} />
      </p>
      {note && <small>{note}</small>}
    </th>
  );
}
