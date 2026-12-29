import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, MinorFactionAnswer, MinorFactionLine } from "@/game/factionTypes";
import { theFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { GrowingPrice } from "@/game/GrowingPrice";
import { useExtraOrFailure } from "@/game/load";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import { UnitsOnce } from "@/game/UnitsOnce";
import { Waiting } from "@/game/Waiting";
import { numberInWords } from "@/game/words";
import { Drawing, Facts, ForModders, OpenedList, OpenedSection } from "@/parts/Opened";
import { pictureOfLine } from "@/units/pictures";
import { AllEffects } from "../Traits";
import { othersInWords } from "../words";
import { ElderLines } from "./ElderLines";
import { HeroLine } from "./HeroLine";
import styles from "./MinorDetails.module.css";

interface MinorDetailsProps {
  line: MinorFactionLine;
  answer: FactionsAnswer;
}

/** Under the row of a minor faction: all that it gives beside what the row says. How it is won over is the same for all, and its page has it. */
export function MinorDetails({ line, answer }: MinorDetailsProps) {
  const { ref, summary, units, buildings } = line;
  const path = `/factions/${encodeURIComponent(ref.key)}`;
  const faction = useExtraOrFailure<MinorFactionAnswer>(path).answer;
  const picture = units.length > 0 ? pictureOfLine(units[0].key) : undefined;
  const emblem = emblemOf(ref);
  const majors = answer.major.map(({ ref }) => ref);
  return (
    <>
      <div>
        {picture ? <img src={picture} alt="" width={300} height={250} className={styles.picture} /> : emblem && <Drawing {...emblem} />}
        <p className={styles.lore}>
          <GameText text={summary} />
        </p>
      </div>
      <div>
        {!faction && <Waiting path={path} of={ref.name} />}
        {buildings.map(({ ref, costs, givesUnits, forOthers }) => (
          <OpenedSection key={ref.key} title={ref.name}>
            <p>
              <GrowingPrice costs={costs} inOneLine />
              {forOthers && <span className="muted">. {othersInWords(forOthers, majors.length)}</span>}
            </p>
            {givesUnits.map((units) => (
              <p key={units.unit.key}>
                Gives <UnitsOnce {...units} />
              </p>
            ))}
          </OpenedSection>
        ))}
        {faction?.populations.map(({ ref: people, collection }) =>
          collection.slice(1).map(({ at, exceptions, opens, effects }) => (
            <OpenedSection key={at} title={`With ${numberInWords(at)} ${people.name}`} note={exceptions.map((other) => `${other.at} for ${theFactions(other.factions)}`).join(", ")}>
              {opens.length > 0 && (
                <p>
                  Opens <Names things={opens} />
                </p>
              )}
              <AllEffects effects={effects} />
            </OpenedSection>
          )),
        )}
        {faction && (
          <OpenedSection title="Its Elder in your Council">
            <ElderLines elder={faction.elder} asEvery={!!answer.sameForAll.asPartner} />
          </OpenedSection>
        )}
      </div>
      <div>
        <Facts
          facts={[
            [
              "Units",
              faction && faction.units.length > 0 && (
                <OpenedList>
                  {faction.units.map(({ ref, health, era }) => (
                    <li key={ref.key}>
                      <ThingLink thing={ref} />
                      <span className="muted">
                        , {health === null ? "Health not known" : `${health} Health`}
                        {era && `, Era\u00a0${era}`}
                      </span>
                    </li>
                  ))}
                </OpenedList>
              ),
            ],
            ["Heroes", faction && faction.heroes.length > 0 && faction.heroes.map((hero) => <HeroLine key={hero.ref.key} hero={hero} factions={majors} />)],
            ["Its quest", faction && faction.quests.length > 0 && <Names things={faction.quests} />],
            ["As Protectorate", line.alliance.flatMap(({ traits }) => traits.map(({ name }) => name)).join(", ")],
          ]}
        />
        <p className={styles.page}>
          <Link to={addressOf(ref)}>The page of the {ref.name}</Link>
        </p>
        <ForModders thing={faction ?? line} />
      </div>
    </>
  );
}
