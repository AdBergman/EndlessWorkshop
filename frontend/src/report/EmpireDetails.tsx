import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { stepWith, useAddress } from "@/app/useAddress";
import { technologies as amountOf } from "@/game/plan/planWords";
import { Facts, OpenedSection } from "@/parts/Opened";
import { phone, useMedia } from "@/parts/useMedia";
import { linesOfEconomy, titles } from "./chartLines";
import { notOnPhone, valueInCell, type EmpireRow } from "./empireColumns";
import type { Report } from "./readReport";
import { LargestSteps, TurnsOf } from "./LargestSteps";
import { citySteps } from "./steps";
import { TurnLines, type TurnProps } from "./TurnLines";

interface EmpireDetailsProps extends TurnProps {
  empire: EmpireRow;
  report: Report;
  /** The reader played this one. */
  onIsMine: () => void;
}

/** What the row of an empire does not say: how its economy went, how often it led, and where the rest of it is. */
export function EmpireDetails({ empire, report, onIsMine, ...turn }: EmpireDetailsProps) {
  const { addressWith } = useAddress();
  const onPhone = useMedia(phone);
  const [hidden, setHidden] = useState<string[]>([]);
  const { index, name } = empire;
  const lines = useMemo(() => linesOfEconomy(report.empires.find((one) => one.index === index)!), [report, index]);
  const led = turnsLed(report, index);
  const researched = report.researched.filter((one) => one.empire === index).length;
  const cities = report.cities.filter((one) => one.empire === index).length;
  const { more, fewer } = citySteps(empire);
  const its = stepWith({ whose: `${index}` });
  return (
    <>
      <OpenedSection title="Economy over the turns">
        <TurnLines {...turn} title="The economy" lines={lines} hidden={hidden} onHide={setHidden} isLow />
      </OpenedSection>
      <div>
        <OpenedSection title="In this game">
          <Facts
            facts={[
              ...(onPhone ? notOnPhone.map((measure): [string, ReactNode] => [titles[measure], valueInCell(empire, measure)]) : []),
              ["Highest score", led && `on ${led.on} of ${led.of} turns`],
              ["Faction", name.faction && <Link to={addressOf(name.faction)}>{name.faction.name}</Link>],
              [
                "Researched",
                researched > 0 && (
                  <Link to={addressWith({ view: "technologies" })} state={its}>
                    {amountOf(researched)}
                  </Link>
                ),
              ],
              [
                "At the end",
                cities > 0 && (
                  <Link to={addressWith({ view: "cities" })} state={its}>
                    {cities} {cities === 1 ? "City" : "Cities"}
                  </Link>
                ),
              ],
              ["More Cities", more.length > 0 && <TurnsOf steps={more} onTurn={turn.onTurn} />],
              ["Fewer Cities", fewer.length > 0 && <TurnsOf steps={fewer} onTurn={turn.onTurn} />],
              [
                "Player",
                !name.isYou && (
                  <button className="link" onClick={onIsMine}>
                    I played this one
                  </button>
                ),
              ],
            ]}
          />
        </OpenedSection>
        <LargestSteps empire={empire} onTurn={turn.onTurn} />
      </div>
    </>
  );
}

/** On how many turns it had more than every other one. Undefined when the report has no scores. */
function turnsLed({ empires }: Report, index: number): { on: number; of: number } | undefined {
  const best = new Map<number, { score: number; by: number | null }>();
  for (const empire of empires) {
    for (const { turn, score } of empire.turns) {
      if (turn === 0 || score === null) continue;
      const before = best.get(turn);
      if (!before || score > before.score) best.set(turn, { score, by: empire.index });
      else if (score === before.score) best.set(turn, { score, by: null });
    }
  }
  return best.size > 0 ? { on: [...best.values()].filter(({ by }) => by === index).length, of: best.size } : undefined;
}
