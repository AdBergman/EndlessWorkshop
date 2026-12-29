import { EffectLines, GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { Text } from "@/game/types";
import type { Deed } from "@/game/winningTypes";
import { Heading } from "./Heading";
import { capital, deedsByTidefall, ordinal } from "./winning";
import styles from "./Deeds.module.css";
import page from "./WinningPage.module.css";

export function Deeds({ deeds }: { deeds: Deed[] }) {
  return (
    <section>
      <Heading id="deeds">
        Deeds <span className="muted">{deeds.length}</span>
      </Heading>
      <p className={page.under}>Only the first empire to reach the objective gets the reward.</p>
      <table className={styles.table} aria-label="Deeds">
        <thead>
          <tr>
            <th scope="col">Deed</th>
            <th scope="col">Objective</th>
            <th scope="col">Reward</th>
          </tr>
        </thead>
        {deedsByTidefall(deeds).map(({ tidefall, deeds }) => (
          <tbody key={tidefall}>
            <tr className={styles.group}>
              <th scope="colgroup" colSpan={3}>
                {capital(ordinal(tidefall))} Tidefall
              </th>
            </tr>
            {deeds.map((deed) => (
              <tr key={deed.ref.key}>
                <th scope="row" id={`deed-${deed.ref.key}`} tabIndex={-1}>
                  {deed.ref.name}
                </th>
                <td>{deed.text ? <GameText text={withoutStart(deed.text)} /> : <NotKnown />}</td>
                <td>
                  <Gives deed={deed} />
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <div className={page.notes}>
        <p>A reward on a Unit, a City or a Works goes to every one in the empire. Movement Points go to all Units.</p>
        <p>
          Whether a deed counts before its Tidefall, or still after it: <NotKnown />
        </p>
      </div>
    </section>
  );
}

const start = "Be the first to ";

/** The line over the table says how every one of these sentences begins. */
function withoutStart([first, ...rest]: Text): Text {
  return first.text?.startsWith(start) ? [{ ...first, text: capital(first.text.slice(start.length)) }, ...rest] : [first, ...rest];
}

function Gives({ deed: { effects, protectorateSlots, heroes } }: { deed: Deed }) {
  const levels = heroes && `${heroes.fromLevel}${heroes.toLevel > heroes.fromLevel ? ` to ${heroes.toLevel}` : ""}`;
  const others = [
    protectorateSlots && `+${protectorateSlots} Protectorate slot${protectorateSlots === 1 ? "" : "s"}`,
    heroes && `${heroes.amount} Heroes of level ${levels} to choose from`,
  ].filter(Boolean);
  if (effects.length === 0 && others.length === 0) return <NotKnown />;
  return (
    <>
      {effects.length > 0 && <EffectLines effects={effects} />}
      {others.join(", ")}
    </>
  );
}
