import { GameText } from "@/game/GameText";
import type { Difficulty, More, UnitBonus } from "@/game/winningTypes";
import { Heading } from "./Heading";
import { SideBySide, type Row } from "./SideBySide";
import { percent } from "./winning";
import styles from "./WinningPage.module.css";

const nothing = (words: string) => <span className="muted">{words}</span>;

const limit = (more?: number) => {
  if (more === undefined) return nothing("No limit");
  return more === 0 ? "No more than you" : `${more} more than you`;
};

const firstRows: Row<Difficulty>[] = [
  { name: "In the game's words", cell: ({ text }) => text && <small><GameText text={text} /></small> },
  { name: "Peace with you", cell: ({ peace }) => (!peace ? nothing("None") : peace.untilTurn ? `Until turn ${peace.untilTurn}` : "The whole game") },
  {
    name: "May plan a war",
    cell: ({ warFromTurn }) => (warFromTurn === undefined ? "Never" : warFromTurn > 0 ? `From turn ${warFromTurn}` : "From the start"),
  },
  { name: "Technologies", cell: ({ technologies }) => limit(technologies) },
  { name: "Territories", cell: ({ territories }) => limit(territories) },
  { name: "Armies it aims for", cell: ({ armies }) => (armies === 1 ? "As usual" : percent(Math.round(100 * (armies - 1)))) },
  { name: "Sees armies out of sight", cell: ({ seesAll }) => (seesAll ? "Yes" : nothing("No")) },
];

const yields = {
  industryAndDust: "Industry and Dust",
  science: "Science",
  influence: "Influence",
  food: "Food",
  approval: "Approval",
};

const lastRows: Row<Difficulty>[] = [
  {
    name: <>Pays less Industry <small>for Units, Districts and most Improvements</small></>,
    cell: ({ lessIndustry }) => less(lessIndustry),
  },
  { name: <>Pays less Influence <small>for Foundations</small></>, cell: ({ lessInfluence }) => less(lessInfluence) },
  {
    name: "Upkeep of its Units",
    cell: ({ lessUpkeep }) => (
      <>
        {less(lessUpkeep?.percent)}
        {lessUpkeep && <small>and after each Tidefall {less(lessUpkeep.eachTidefall)} more</small>}
      </>
    ),
  },
  { name: "Its Units", cell: ({ theirUnits }) => (theirUnits ? <Bonus {...theirUnits} /> : nothing("As usual")) },
  { name: "Your Units", cell: ({ yourUnits }) => (yourUnits ? <Bonus {...yourUnits} /> : nothing("As usual")) },
];

const less = (part?: number) => (part ? percent(-part) : nothing("As usual"));

export function Difficulties({ difficulties }: { difficulties: Difficulty[] }) {
  const growing = difficulties.flatMap(({ cities }) => Object.values(cities)).find(({ upToTerritories }) => upToTerritories);
  const eras = growing?.eras.map(({ era }) => era).join(" / ");
  const inCities = Object.entries(yields).map(([key, name]): Row<Difficulty> => ({
    name: <>{name} of its Cities {eras && <small>in Era {eras}</small>}</>,
    cell: ({ cities }) => <InEachEra more={cities[key as keyof typeof yields]} />,
  }));
  return (
    <section>
      <Heading id="difficulty">Difficulty: what the computer players may do</Heading>
      <SideBySide label="Difficulties" place="difficulty" columns={difficulties} rows={[...firstRows, ...inCities, ...lastRows]} isWide />
      <div className={styles.notes}>
        <p>The turns of peace are for Normal speed and stretch with it. The turns of war do not.</p>
        {growing && (
          <p>
            What its Cities make holds as long as it has no more than {growing.upToTerritories} Territories. With{" "}
            {2 * growing.upToTerritories!} it gets half of the bonus.
          </p>
        )}
      </div>
    </section>
  );
}

/** "+15 / +34 / +114%", or one number when it is the same in every Era. */
function InEachEra({ more }: { more?: More }) {
  if (!more) return nothing("As usual");
  return [...new Set(more.eras.map((era) => percent(era.percent)))].join(" / ").replaceAll("% /", " /");
}

function Bonus({ eachTidefall, ...now }: UnitBonus) {
  return (
    <>
      {inOneLine(now)}
      {eachTidefall && <small>and after each Tidefall {inOneLine(eachTidefall)} more</small>}
    </>
  );
}

const and = new Intl.ListFormat("en-GB");

/** "+10% Damage and Experience, +14% Health". */
function inOneLine({ damage, health, experience }: Omit<UnitBonus, "eachTidefall">): string {
  const all = { Damage: damage, Health: health, Experience: experience };
  const names = Object.keys(all) as (keyof typeof all)[];
  return [...new Set(Object.values(all))]
    .flatMap((value) => (value ? [`${percent(value)} ${and.format(names.filter((name) => all[name] === value))}`] : []))
    .join(", ");
}
