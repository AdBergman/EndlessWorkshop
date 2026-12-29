import type { MajorFactionAnswer } from "@/game/factionTypes";
import { Actions } from "./Actions";
import { Buildings } from "./Buildings";
import { CannotHave } from "./CannotHave";
import { Explained, HowItPlays, Lore, StoryOf } from "./FactionTexts";
import { GaugeSteps } from "./Gauge";
import { Heroes } from "./Heroes";
import { OwnPrices, OwnSeats } from "./OwnThings";
import { gaugePlace, type Part } from "./parts";
import { People } from "./People";
import { Research } from "./Research";
import { StanceActions } from "./StanceActions";
import { Stances } from "./Stances";
import { StartsWith } from "./StartsWith";
import { Compared, Versions } from "./Versions";
import { AllEffects, Traits } from "./Traits";
import { Units } from "./Units";
import { isTechnologyFromTheStart, notSaidYet } from "./words";

/** The first part. Something of it is there before the answer. */
export const howItPlays = { id: "plays", title: "How it plays" };

/**
 * What the page of a faction shows, in its order: first what a player moves about, then what lies behind it. What a faction does not have is
 * not here.
 *
 * @param others how many other factions there are
 */
export function partsOf(faction: MajorFactionAnswer, others: number): Part[] {
  const { cannotHave, playedByTheComputer, populations, units, heroes, technologies, buildings, sharedBuildings } = faction;
  const chosen = `faction=${encodeURIComponent(faction.ref.key)}`;
  const traits = faction.traits.filter((trait) => !isTechnologyFromTheStart(trait));
  const systems = systemsOf(faction);
  const original = faction.versions.find(({ isTheOriginal }) => isTheOriginal);
  const parts: (Part | false)[] = [
    { ...howItPlays, content: <HowItPlays faction={faction} /> },
    { id: "start", title: "You start with", content: <StartsWith faction={faction} /> },
    units.length > 0 && {
      id: "units",
      title: "Units",
      count: units.length,
      more: { to: `/units?${chosen}`, words: "All numbers, abilities and prices" },
      content: <Units units={units} faction={faction} />,
    },
    heroes.length > 0 && {
      id: "heroes",
      title: "Heroes",
      count: heroes.length,
      more: { to: `/heroes?${chosen}`, words: "Council seats and skills" },
      content: <Heroes faction={faction} />,
    },
    systems.length > 0 && { id: "systems", title: "What is its own", content: null, own: systems },
    original
      ? { id: "traits", title: `Different from the ${original.faction.name}`, content: <Compared faction={faction} original={original} traits={traits} /> }
      : {
          id: "traits",
          title: "Traits",
          count: traits.length,
          content: (
            <>
              <Versions of={faction} />
              <Traits traits={traits} />
            </>
          ),
        },
    populations.length > 0 && { id: "population", title: "Population", count: populations.length, content: <People faction={faction} /> },
    technologies.length > 0 && {
      id: "research",
      title: "Research",
      count: technologies.length,
      more: { to: `/tech?${chosen}&own=1`, words: "Prices, and what each one needs first" },
      content: <Research faction={faction} others={others} />,
      isFolded: "onPhone",
    },
    buildings.length + sharedBuildings.length > 0 && {
      id: "buildings",
      title: "Buildings",
      count: buildings.length + sharedBuildings.length,
      more: { to: `/cities?${chosen}`, words: "Prices, and all else that its Cities can build" },
      content: <Buildings faction={faction} others={others} />,
      isFolded: "onPhone",
    },
    { id: "cannot-have", title: "What it cannot have", count: cannotHave.count || undefined, content: <CannotHave cannotHave={cannotHave} /> },
    { id: "story", title: "Story", content: <StoryOf faction={faction} /> },
    { id: "computer", title: "When the computer plays it", content: <Explained things={playedByTheComputer} /> },
    { id: "lore", title: "Lore", content: <Lore faction={faction} /> },
  ];
  return parts.filter((part) => part !== false);
}

/** Out of date: this word says that Eras open the powers, and the gauge says what really does. */
const outdatedWord = "GameHolyCommandment";

/** What it has and others do not, except its people, units, heroes, technologies and buildings. */
function systemsOf(faction: MajorFactionAnswer): Part[] {
  const { affinity, affinityEffects, gauges, stances, prices, ownSeats, highestLevel } = faction;
  const opened = gauges.flatMap(({ steps }) => steps.flatMap(({ opens }) => opens.map(({ key }) => key)));
  const actions = faction.actions.toSorted((a, b) => opened.indexOf(a.ref.key) - opened.indexOf(b.ref.key));
  // With stances an action has a price for each of them, in a table of their own. Else it stands at the step that opens it.
  const atSteps = stances.length > 0 ? [] : actions;
  const alwaysOpen = atSteps.filter(({ ref }) => !opened.includes(ref.key));
  // Links to an action lead to the first of these places.
  const home = gauges.findIndex(({ steps }) => steps.some(({ opens }) => opens.some(({ key }) => atSteps.some(({ ref }) => ref.key === key))));
  const words = faction.terms.filter(({ ref }) => ref.key !== outdatedWord);
  const parts: (Part | false)[] = [
    affinityEffects.length > 0 && { id: "affinity", title: `Affinity: ${affinity}`, content: <AllEffects effects={affinityEffects} /> },
    ...gauges.map((gauge, index) => ({
      id: gaugePlace(index),
      title: gauge.name,
      count: gauge.steps.length,
      content: (
        <GaugeSteps
          gauge={{ ...gauge, text: notSaidYet(gauge, faction) }}
          actions={atSteps}
          place={index === home ? "actions" : undefined}
          words={words}
        />
      ),
    })),
    stances.length > 0 && {
      id: "actions",
      title: "Actions",
      count: actions.length,
      content: <StanceActions faction={faction} actions={actions} />,
    },
    alwaysOpen.length > 0 && {
      id: home < 0 ? "actions" : "other-actions",
      title: home < 0 ? "Actions" : "Other actions",
      count: alwaysOpen.length,
      content: <Actions actions={alwaysOpen} />,
    },
    stances.length > 0 && { id: "stances", title: "Stances", count: stances.length, content: <Stances stances={stances} actions={actions} highestLevel={highestLevel} /> },
    prices.length > 0 && { id: "prices", title: "Prices of its own", count: prices.length, content: <OwnPrices prices={prices} /> },
    ownSeats.length > 0 && { id: "seat", title: "A Council seat of its own", content: <OwnSeats seats={ownSeats} /> },
    words.length > 0 && { id: "words", title: "Its own words", count: words.length, content: <Explained things={words} />, isFolded: true },
  ];
  return parts.filter((part) => part !== false);
}
