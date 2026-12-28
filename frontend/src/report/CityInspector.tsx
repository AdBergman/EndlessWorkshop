import type { ReactNode } from "react";
import { isFor } from "@/game/isFor";
import type { CitiesAnswer } from "@/game/cityTypes";
import { useExtra } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, Ref } from "@/game/types";
import { numberInWords } from "@/game/words";
import { InspectorSection } from "@/parts/Inspector";
import type { City } from "./city";
import { approvalInWords, foodInWords, fortificationInWords, growthInWords, ofRoom, percentInWords, statesOf } from "./cityWords";
import type { EmpireName } from "./empires";
import { EmpireLabel } from "./EmpireLabel";
import styles from "./ReportPage.module.css";

interface CityInspectorProps {
  city: City;
  empire: EmpireName;
  factions: MajorFaction[];
}

/** Everything that the report says of a City. */
export function CityInspector({ city, empire, factions }: CityInspectorProps) {
  const { name, industry, districts, territories, militia, builds, foodGain, isCapital, fromCapital } = city;
  // Which of our buildings that is. The names are compared here, and nothing of the report is asked for.
  const buildings = useExtra<CitiesAnswer>("/cities");
  const built = builds !== null && buildings && buildingCalled(builds, buildings, factions.find(({ key }) => key === empire.faction?.key));
  const states = statesOf(city);
  return (
    <>
      <div className={styles.city}>
        <h2>{name ?? "A City without a name"}</h2>
        <small>
          <EmpireLabel empire={empire} />
          {states.length > 0 && ` · ${states.join(" · ")}`}
        </small>
      </div>
      <InspectorSection title="Has">
        <Facts
          facts={{
            Population: ofRoom(city),
            Industry: numberOrNothing(industry),
            Approval: approvalInWords(city),
            Districts: numberOrNothing(districts),
            Territories: numberOrNothing(territories),
            ...(!isCapital && { "Distance to the Capital": numberOrNothing(fromCapital) }),
          }}
        />
      </InspectorSection>
      <InspectorSection title="Grows">
        <p className={styles.growth}>{growthInWords(city) ?? <NotKnown />}</p>
        <Facts facts={{ Food: foodInWords(city), "Food gain": percentInWords(foodGain) }} />
      </InspectorSection>
      <InspectorSection title="Builds">{builds === null ? <NotKnown /> : built ? <ThingLink thing={built}>{builds}</ThingLink> : builds}</InspectorSection>
      <InspectorSection title="Defends">
        <Facts facts={{ Fortification: fortificationInWords(city), Militia: numberOrNothing(militia) }} />
      </InspectorSection>
    </>
  );
}

const numberOrNothing = (value: number | null) => (value === null ? undefined : numberInWords(value));

function Facts({ facts }: { facts: Record<string, ReactNode> }) {
  return (
    <dl className={styles.facts}>
      {Object.entries(facts).map(([title, value]) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{value ?? <NotKnown />}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Of two with one name, the one that the faction has of its own. */
function buildingCalled(name: string, { districts, improvements }: CitiesAnswer, faction: MajorFaction | undefined): Ref | undefined {
  const called = [...districts.map(({ building }) => building), ...improvements].filter((building) => building.ref.name === name && isFor(building, faction));
  const own = faction && called.find(({ onlyFor }) => onlyFor.length > 0);
  const forAll = called.find(({ onlyFor }) => onlyFor.length === 0);
  // Without the faction nobody can tell which of several it is.
  return (own ?? forAll ?? (called.length === 1 ? called[0] : undefined))?.ref;
}
