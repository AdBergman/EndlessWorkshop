import { theFactions } from "@/game/forWhom";
import type { Speed, WinningAnswer } from "@/game/winningTypes";
import { Heading } from "./Heading";
import { SideBySide, type Row } from "./SideBySide";
import { capital, ordinal, tidefallsOf, turnsInWords, wholeTurns } from "./winning";
import styles from "./WinningPage.module.css";

const and = new Intl.ListFormat("en-GB");

export function Speeds({ winning: { speeds, maps, turnsToHold, fixedPrices } }: { winning: WinningAnswer }) {
  const tidefalls = tidefallsOf(maps).map((turns): Row<Speed> => ({
    name: (
      <>
        {turns.isLast ? "Last" : capital(ordinal(turns.tidefall))} Tidefall {turns.on && <small>on {and.format(turns.on)}</small>}
      </>
    ),
    cell: ({ tidefalls }) => turnsInWords(turns, tidefalls),
  }));
  const rows: Row<Speed>[] = [
    {
      name: "Last turn",
      cell: ({ lastTurn, describedTurn }) => (
        <>
          {lastTurn} {describedTurn && <small>The game's own text says {describedTurn}</small>}
        </>
      ),
    },
    { name: "Most prices", cell: ({ prices }) => (prices === 1 ? "As usual" : `× ${prices}`) },
    ...tidefalls,
    ...(turnsToHold ? [{ name: "Turns to hold what a path asks for", cell: ({ hold }: Speed) => wholeTurns(turnsToHold * hold) }] : []),
    { name: "Turns without a Capital until an empire is out", cell: ({ turnsWithoutCapital }) => turnsWithoutCapital },
    { name: "Turns without Dust until it is out", cell: ({ turnsWithoutDust }) => turnsWithoutDust },
  ];
  const drawnAtTheStart = maps.filter(({ tidefalls }) => !tidefalls).map(({ name }) => name);
  return (
    <section>
      <Heading id="speed">Game speed</Heading>
      <SideBySide label="Game speeds" place="speed" columns={speeds} rows={rows} />
      <div className={styles.notes}>
        <p>
          Most prices in Industry, Dust, Influence, Science, Food, Corpses and resources change with the speed. What you earn stays the same.
        </p>
        {fixedPrices.length > 0 && (
          <details>
            <summary>These {fixedPrices.length} prices are the same at every speed</summary>
            <ul>
              {fixedPrices.map(({ words, factions }) => (
                <li key={words}>
                  {factions.length > 0 && <>Only {theFactions(factions)}: </>}
                  {words}
                </li>
              ))}
            </ul>
          </details>
        )}
        {speeds.every(({ statuses }) => statuses === 1) && <p>Movement and the turns of a status are the same at every speed.</p>}
        <p>
          How the game rounds the turns is not known.
          {drawnAtTheStart.length > 0 && ` Nor is when the Tidefalls come on a map of the type ${and.format(drawnAtTheStart)}.`}
        </p>
      </div>
    </section>
  );
}
