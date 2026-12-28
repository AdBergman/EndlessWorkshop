import { GameText } from "@/game/GameText";
import type { Difficulty, UnitBonus } from "@/game/winningTypes";
import { Heading } from "./Heading";
import { SideBySide, type Row } from "./SideBySide";
import { percent } from "./winning";
import styles from "./WinningPage.module.css";

const nothing = (words: string) => <span className="muted">{words}</span>;

const limit = (more?: number) => {
  if (more === undefined) return nothing("No limit");
  return more === 0 ? "No more than you" : `${more} more than you`;
};

const rows: Row<Difficulty>[] = [
  { name: "Peace with you", cell: ({ peace }) => (!peace ? nothing("None") : peace.untilTurn ? `Until turn ${peace.untilTurn}` : "The whole game") },
  {
    name: "May plan a war",
    cell: ({ warFromTurn }) => (warFromTurn === undefined ? "Never" : warFromTurn > 0 ? `From turn ${warFromTurn}` : "From the start"),
  },
  { name: "Technologies", cell: ({ technologies }) => limit(technologies) },
  { name: "Territories", cell: ({ territories }) => limit(territories) },
  { name: "Armies it wants", cell: ({ armies }) => (armies === 1 ? "As usual" : `× ${armies}`) },
  { name: "Sees armies out of sight", cell: ({ seesAll }) => (seesAll ? "Yes" : nothing("No")) },
];

const lastRows: Row<Difficulty>[] = [
  { name: "Its Units", cell: ({ theirUnits }) => (theirUnits ? <Bonus {...theirUnits} /> : nothing("As usual")) },
  { name: "Your Units", cell: ({ yourUnits }) => (yourUnits ? <Bonus {...yourUnits} /> : nothing("As usual")) },
  { name: "In the game's words", cell: ({ text }) => text && <small><GameText text={text} /></small> },
];

export function Difficulties({ difficulties }: { difficulties: Difficulty[] }) {
  const more = difficulties.find(({ more }) => more)?.more;
  const eras = (more?.eras ?? []).map(({ era }, index) => ({
    name: `More Industry and Dust in Era ${era}`,
    cell: ({ more }: Difficulty) => (more ? percent(more.eras[index].percent) : nothing("None")),
  }));
  return (
    <section>
      <Heading id="difficulty">Difficulty: what the computer players may do</Heading>
      <SideBySide label="Difficulties" place="difficulty" columns={difficulties} rows={[...rows, ...eras, ...lastRows]} isWide />
      <div className={styles.notes}>
        <p>The turns of peace are for Normal speed and stretch with it. The turns of war do not.</p>
        {more && (
          <p>
            More Industry and Dust: in each of its Cities, as long as it has no more than {more.upToTerritories} Territories. With{" "}
            {2 * more.upToTerritories} it is half of that.
          </p>
        )}
      </div>
    </section>
  );
}

function Bonus({ damage, health, experience, eachTidefall }: UnitBonus) {
  return (
    <>
      {damageAndHealth({ damage, health })}
      {experience && `, ${percent(experience)} Experience`}
      {eachTidefall && <small>and after each Tidefall {damageAndHealth(eachTidefall)} more</small>}
    </>
  );
}

const damageAndHealth = ({ damage, health }: { damage: number; health: number }) =>
  damage === health ? `${percent(damage)} Damage and Health` : `${percent(damage)} Damage, ${percent(health)} Health`;
