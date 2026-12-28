import type { MajorFactionAnswer } from "@/game/factionTypes";
import { Actions } from "./Actions";
import { CannotHave } from "./CannotHave";
import { Explained, HowItPlays, Lore, StoryOf } from "./FactionTexts";
import { GaugeSteps } from "./Gauge";
import { OwnPrices, OwnSeats, OwnWords } from "./OwnThings";
import type { Part } from "./parts";
import { StanceActions } from "./StanceActions";
import { Stances } from "./Stances";
import { StartsWith } from "./StartsWith";
import { AllEffects, Traits } from "./Traits";
import { isTechnologyFromTheStart } from "./words";

/** What the page of a faction shows, in its order. What a faction does not have is not here. */
export function partsOf(faction: MajorFactionAnswer): Part[] {
  const { howItPlays, cannotHave, playedByTheComputer, actions } = faction;
  const traits = faction.traits.filter((trait) => !isTechnologyFromTheStart(trait));
  const systems = systemsOf(faction);
  const closed = { id: "cannot-have", title: "Cannot have", count: cannotHave.count };
  return [
    { id: "plays", title: "How it plays", content: <HowItPlays cards={howItPlays} /> },
    { id: "start", title: "You start with", content: <StartsWith faction={faction} /> },
    {
      ...closed,
      content: <CannotHave heading={closed} cannotHave={cannotHave} />,
      hasOwnHeading: true,
      isEmpty: cannotHave.count + cannotHave.openedByPeoples.length === 0,
    },
    { id: "traits", title: "Traits", count: traits.length, content: <Traits traits={traits} /> },
    ...(systems.length > 0 ? [{ id: "systems", title: "Its own systems", content: actions.length > 0 && <small>Turns are for Normal speed.</small>, own: systems }] : []),
    { id: "story", title: "Story", content: <StoryOf story={faction.story} /> },
    { id: "computer", title: "When the computer plays it", content: <Explained things={playedByTheComputer} /> },
    { id: "lore", title: "Lore", content: <Lore faction={faction} /> },
  ];
}

/** Out of date: this word says that Eras open the powers, and the gauge says what really does. */
const outdatedWord = "GameHolyCommandment";

/** What it has and others do not, except its units, heroes, technologies and buildings. */
function systemsOf(faction: MajorFactionAnswer): Part[] {
  const { affinity, affinityEffects, gauges, stances, prices, ownSeats, highestLevel } = faction;
  const opened = gauges.flatMap(({ steps }) => steps.flatMap(({ opens }) => opens.map(({ key }) => key)));
  const actions = faction.actions.toSorted((a, b) => opened.indexOf(a.ref.key) - opened.indexOf(b.ref.key));
  const words = faction.terms.filter(({ ref }) => ref.key !== outdatedWord);
  const parts: (Part | false)[] = [
    affinityEffects.length > 0 && { id: "affinity", title: `Affinity: ${affinity}`, content: <AllEffects effects={affinityEffects} /> },
    ...gauges.map((gauge, index) => ({
      id: index > 0 ? `gauge-${index + 1}` : "gauge",
      title: gauge.name,
      count: gauge.steps.length,
      content: <GaugeSteps gauge={gauge} actions={actions} words={words} />,
    })),
    actions.length > 0 && {
      id: "actions",
      title: "Actions",
      count: actions.length,
      content: stances.length > 0 ? <StanceActions faction={faction} actions={actions} /> : <Actions actions={actions} />,
    },
    stances.length > 0 && { id: "stances", title: "Stances", count: stances.length, content: <Stances stances={stances} actions={actions} highestLevel={highestLevel} /> },
    prices.length > 0 && { id: "prices", title: "Prices of its own", count: prices.length, content: <OwnPrices prices={prices} /> },
    ownSeats.length > 0 && { id: "seat", title: "A Council seat of its own", content: <OwnSeats seats={ownSeats} /> },
    words.length > 0 && { id: "words", title: "Its own words", count: words.length, content: <OwnWords words={words} />, isFolded: true },
  ];
  return parts.filter((part) => part !== false);
}
