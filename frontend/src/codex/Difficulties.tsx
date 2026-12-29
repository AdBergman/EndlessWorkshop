import { GameText } from "@/game/GameText";
import type { Difficulty, More, UnitBonus } from "@/game/winningTypes";
import { Heading } from "./Heading";
import { SideBySide, type Row } from "./SideBySide";
import { percent } from "./winning";
import styles from "./WinningPage.module.css";

const nothing = (words: string) => <span className="muted">{words}</span>;

const limit = (more?: number) => {
  if (more === undefined) return nothing("No limit");
  return more === 0 ? "No more than the player" : `${more} more than the player`;
};

const says: Row<Difficulty> = { name: "Description", cell: ({ text }) => text && <span className="muted"><GameText text={text} /></span> };

const firstRows: Row<Difficulty>[] = [
  { name: "Peace with the player", cell: ({ peace }) => (!peace ? nothing("None") : peace.untilTurn ? `Until turn ${peace.untilTurn}` : "The whole game") },
  {
    name: "War planning",
    cell: ({ warFromTurn }) => (warFromTurn === undefined ? "Never" : warFromTurn > 0 ? `From turn ${warFromTurn}` : "From the start"),
  },
  { name: "Technologies", cell: ({ technologies }) => limit(technologies) },
  { name: "Territories", cell: ({ territories }) => limit(territories) },
  { name: "Army target", cell: ({ armies }) => (armies === 1 ? nothing("–") : percent(Math.round(100 * (armies - 1)))) },
  { name: "Vision of all armies", cell: ({ seesAll }) => (seesAll ? "Yes" : nothing("No")) },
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
    name: <>Industry prices <small>for Units, Districts and most Improvements</small></>,
    cell: ({ lessIndustry }) => less(lessIndustry),
  },
  { name: <>Influence prices <small>for Foundations</small></>, cell: ({ lessInfluence }) => less(lessInfluence) },
  {
    name: "Upkeep of Units",
    cell: ({ lessUpkeep }) => (
      <>
        {less(lessUpkeep?.percent)}
        {lessUpkeep && <small>and after each Tidefall {less(lessUpkeep.eachTidefall)} more</small>}
      </>
    ),
  },
  { name: "AI Units", cell: ({ theirUnits }) => (theirUnits ? <Bonus {...theirUnits} /> : nothing("–")) },
  { name: "Player Units", cell: ({ yourUnits }) => (yourUnits ? <Bonus {...yourUnits} /> : nothing("–")) },
];

const less = (part?: number) => (part ? percent(-part) : nothing("–"));

export function Difficulties({ difficulties }: { difficulties: Difficulty[] }) {
  const growing = difficulties.flatMap(({ cities }) => Object.values(cities)).find(({ upToTerritories }) => upToTerritories);
  const eras = growing?.eras.map(({ era }) => era).join(" / ");
  const inCities = Object.entries(yields).map(([key, name]): Row<Difficulty> => ({
    name: <>{name} in Cities {eras && <small>in Era {eras}</small>}</>,
    cell: ({ cities }) => <InEachEra more={cities[key as keyof typeof yields]} />,
  }));
  return (
    <section>
      <Heading id="difficulty">Difficulty</Heading>
      <p className={styles.under}>Bonuses and limits of the computer players.</p>
      <SideBySide label="Difficulties" place="difficulty" columns={difficulties} says={says} rows={[...firstRows, ...inCities, ...lastRows]} />
      <div className={styles.notes}>
        <p>The turns of peace are for Normal speed and stretch with it. The turns of war do not.</p>
        {growing && (
          <p>
            The bonuses of the Cities are full up to {growing.upToTerritories} Territories. With {2 * growing.upToTerritories!} they are half.
          </p>
        )}
      </div>
    </section>
  );
}

/** "+15 / +34 / +114%", or one number when it is the same in every Era. */
function InEachEra({ more }: { more?: More }) {
  if (!more) return nothing("–");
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
