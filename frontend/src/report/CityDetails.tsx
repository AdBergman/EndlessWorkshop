import { isFor } from "@/game/isFor";
import type { CitiesAnswer } from "@/game/cityTypes";
import { useExtra } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, Ref } from "@/game/types";
import { numberInWords } from "@/game/words";
import { Facts, OpenedSection } from "@/parts/Opened";
import { phone, useMedia } from "@/parts/useMedia";
import type { City } from "./city";
import { foodInWords, growthInWords, percentInWords } from "./cityWords";
import type { EmpireName } from "./empires";

interface CityDetailsProps {
  city: City;
  empire: EmpireName;
  factions: MajorFaction[];
}

/** What the report says of a City beside what stands in its row. */
export function CityDetails({ city, empire, factions }: CityDetailsProps) {
  const { industry, districts, territories, fortification, fortificationLevel, militia, builds, foodGain, isCapital, fromCapital } = city;
  const onPhone = useMedia(phone);
  // Which of our buildings that is. The names are compared here, and nothing of the report is asked for.
  const buildings = useExtra<CitiesAnswer>("/cities");
  const built = builds !== null && buildings && buildingCalled(builds, buildings, factions.find(({ key }) => key === empire.faction?.key));
  return (
    <>
      <OpenedSection title="Growth and production">
        <Facts
          facts={[
            ["Population", growthInWords(city) ?? <NotKnown />],
            ["Food", foodInWords(city) ?? <NotKnown />],
            ["Food gain", percentInWords(foodGain) ?? <NotKnown />],
            // The row has it as a whole number.
            ["Industry", industry !== null && !Number.isInteger(industry) && numberInWords(industry)],
            ["Production", builds === null ? <NotKnown /> : built ? <ThingLink thing={built}>{builds}</ThingLink> : builds],
          ]}
        />
      </OpenedSection>
      <OpenedSection title="Size and defense">
        <Facts
          facts={[
            // They have no column there.
            ["Districts", onPhone && amountOf(districts)],
            ["Territories", onPhone && amountOf(territories)],
            ["Fortification", onPhone && amountOf(fortification)],
            ["Fortified", fortificationLevel === null ? <NotKnown /> : `level ${fortificationLevel}`],
            ["Militia", amountOf(militia)],
            ["Distance to Capital", !isCapital && amountOf(fromCapital)],
          ]}
        />
      </OpenedSection>
    </>
  );
}

const amountOf = (value: number | null) => (value === null ? <NotKnown /> : numberInWords(Math.round(value)));

/** Of two with one name, the one that the faction has of its own. */
function buildingCalled(name: string, { districts, improvements }: CitiesAnswer, faction: MajorFaction | undefined): Ref | undefined {
  const called = [...districts.map(({ building }) => building), ...improvements].filter((building) => building.ref.name === name && isFor(building, faction));
  const own = faction && called.find(({ onlyFor }) => onlyFor.length > 0);
  const forAll = called.find(({ onlyFor }) => onlyFor.length === 0);
  // Without the faction nobody can tell which of several it is.
  return (own ?? forAll ?? (called.length === 1 ? called[0] : undefined))?.ref;
}
