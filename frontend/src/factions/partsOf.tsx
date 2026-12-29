import type { MajorFactionAnswer, MajorFactionLine } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { Actions } from "./Actions";
import { Buildings } from "./Buildings";
import { CannotHave } from "./CannotHave";
import { Explained, HowItPlays, StoryOf, Summary } from "./FactionTexts";
import { recruited } from "./forms";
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
import { isTechnologyFromTheStart, notSaidYet, someOf } from "./words";

/* The first two. The list of all factions knows something of both, so they are there before the answer. */
const playstyle = { id: "plays", title: "Playstyle" };
const start = { id: "start", title: "Start", isBeside: true } as const;

export const knownParts = ({ summary, startsWith }: MajorFactionLine): Part[] => [
  { ...playstyle, content: <Summary text={summary} /> },
  { ...start, content: <StartsWith faction={{ startsWith, units: [], heroes: [], traits: [], technologies: [] }} /> },
];

/**
 * What the page of a faction shows, in its order: first what a player moves about, then what lies behind it. What a faction does not have is
 * not here.
 *
 * @param others how many other factions there are
 */
export function partsOf(faction: MajorFactionAnswer, others: number): Part[] {
  const { populations, units, heroes, technologies, buildings, sharedBuildings } = faction;
  const chosen = `faction=${encodeURIComponent(faction.ref.key)}`;
  const original = faction.versions.find(({ isTheOriginal }) => isTheOriginal);
  const unique = uniqueTo(faction);
  const parts: (Part | false)[] = [
    { ...playstyle, content: <HowItPlays faction={faction} /> },
    { ...start, content: <StartsWith faction={faction} /> },
    units.length > 0 && {
      id: "units",
      title: "Units",
      count: units.length,
      behind: namesOf(recruited(units)),
      more: { to: `/units?${chosen}`, words: "All numbers, abilities and prices" },
      content: <Units units={units} faction={faction} />,
    },
    heroes.length > 0 && {
      id: "heroes",
      title: "Heroes",
      count: heroes.length,
      behind: namesOf(heroes),
      more: { to: `/heroes?${chosen}`, words: "Council seats and skills" },
      content: <Heroes faction={faction} />,
    },
    { id: "systems", title: "Unique", behind: unique.map(({ title }) => title).join(", "), content: null, own: unique },
    !!original && {
      id: "traits",
      title: `Differences from the ${original.faction.name}`,
      content: <Compared faction={faction} original={original} traits={boughtTraits(faction)} />,
    },
    populations.length > 0 && { id: "population", title: "Population", count: populations.length, behind: namesOf(populations), content: <People faction={faction} /> },
    technologies.length > 0 && {
      id: "research",
      title: "Research",
      count: technologies.length,
      behind: namesOf(technologies),
      more: { to: `/tech?${chosen}&own=1`, words: "Prices and requirements" },
      content: <Research faction={faction} others={others} />,
      isFolded: "onPhone",
    },
    buildings.length + sharedBuildings.length > 0 && {
      id: "buildings",
      title: "Buildings",
      count: buildings.length + sharedBuildings.length,
      behind: namesOf([...buildings, ...sharedBuildings]),
      more: { to: `/cities?${chosen}`, words: "Prices and all other buildings" },
      content: <Buildings faction={faction} others={others} />,
      isFolded: "onPhone",
    },
    { id: "story", title: "Story", behind: inStory(faction), content: <StoryOf faction={faction} /> },
  ];
  return parts.filter((part) => part !== false);
}

const namesOf = (things: { ref: Ref }[]) => someOf(things.map(({ ref }) => ref.name));

/** "6 chapters, 3 side quests and lore". */
function inStory({ story: { chapters, sideQuests } }: MajorFactionAnswer): string {
  const several = (amount: number, word: string) => (amount > 0 ? [`${amount} ${word}${amount === 1 ? "" : "s"}`] : []);
  return [...several(chapters.length, "chapter"), ...several(sideQuests.length, "side quest"), "lore"].join(", ");
}

/** Out of date: this word says that Eras open the powers, and the gauge says what really does. */
const outdatedWord = "GameHolyCommandment";

/** Those that are not a technology: such a one stands in the start. */
const boughtTraits = ({ traits }: MajorFactionAnswer) => traits.filter((trait) => !isTechnologyFromTheStart(trait));

/** What it has and others do not, except its people, units, heroes, technologies and buildings, and what only others have. */
function uniqueTo(faction: MajorFactionAnswer): Part[] {
  const { affinity, affinityEffects, gauges, stances, prices, ownSeats, highestLevel, cannotHave, playedByTheComputer, versions } = faction;
  const traits = boughtTraits(faction);
  // The traits of a version stand beside those of the original.
  const isVersion = versions.some(({ isTheOriginal }) => isTheOriginal);
  const opened = gauges.flatMap(({ steps }) => steps.flatMap(({ opens }) => opens.map(({ key }) => key)));
  const actions = faction.actions.toSorted((a, b) => opened.indexOf(a.ref.key) - opened.indexOf(b.ref.key));
  // With stances an action has a price for each of them, in a table of their own. Else it stands at the step that opens it.
  const atSteps = stances.length > 0 ? [] : actions;
  const alwaysOpen = atSteps.filter(({ ref }) => !opened.includes(ref.key));
  // Links to an action lead to the first of these places.
  const home = gauges.findIndex(({ steps }) => steps.some(({ opens }) => opens.some(({ key }) => atSteps.some(({ ref }) => ref.key === key))));
  const words = faction.terms.filter(({ ref }) => ref.key !== outdatedWord);
  const parts: (Part | false)[] = [
    isVersion
      ? affinityEffects.length > 0 && { id: "affinity", title: `Affinity: ${affinity}`, content: <AllEffects effects={affinityEffects} /> }
      : {
          id: "traits",
          title: "Traits",
          count: traits.length,
          content: (
            <>
              <Versions of={faction} />
              <Traits traits={traits} affinity={{ name: affinity, effects: affinityEffects }} />
            </>
          ),
        },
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
    prices.length > 0 && { id: "prices", title: "Prices", count: prices.length, content: <OwnPrices prices={prices} /> },
    ownSeats.length > 0 && { id: "seat", title: "Council seat", content: <OwnSeats seats={ownSeats} /> },
    { id: "cannot-have", title: "Not available", count: cannotHave.count || undefined, content: <CannotHave cannotHave={cannotHave} /> },
    { id: "computer", title: "AI behavior", content: <Explained things={playedByTheComputer} /> },
    words.length > 0 && { id: "words", title: "Glossary", count: words.length, content: <Explained things={words} />, isFolded: true },
  ];
  return parts.filter((part) => part !== false);
}
