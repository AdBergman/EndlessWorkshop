import { use, type ReactNode } from "react";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import PageSeo, { PageIsThere } from "@/components/Seo/PageSeo";
import { viewSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { Emblem } from "@/game/Emblem";
import type { EventRow, EventsAnswer } from "@/game/eventTypes";
import { theFactions } from "@/game/forWhom";
import { load, useExtra } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import type { QuestsAnswer } from "@/game/questTypes";
import { TakeAlong } from "@/game/TakeAlong";
import type { Ref } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { Filtered, type Filter } from "@/parts/Filtered";
import { GroupHeading } from "@/parts/GroupHeading";
import type { Tab } from "@/parts/Tabs";
import { chosenOf, filtersOf, groupsOfEvents, momentInWords, usuallyWithout, type EventFilters } from "./events";
import { ChooseEra } from "./ChooseEra";
import { EventTable } from "./EventTable";
import { count } from "./groups";
import { QuestSearch } from "./QuestSearch";
import styles from "./AllEvents.module.css";

interface AllEventsProps {
  tabs: { label: string; tabs: Tab[] };
  /** What a search has found stands instead of the list. It looks at quests and events of all factions alike. */
  results: ReactNode;
  found?: number;
}

const noFilters = { faction: null, stays: null, takes: null };

/** All events, by what lets them come, with everything that their answers do. */
export function AllEvents({ tabs, results, found }: AllEventsProps) {
  const { params, filterBy } = useAddress();
  const events = useExtra<EventsAnswer>(results ? undefined : "/events")?.events;
  const factions = useExtra<QuestsAnswer>("/quests")?.stories.map(({ faction }) => faction);
  const filters = filtersOf(params);
  const faction = factions?.find(({ key }) => key === filters.faction);
  const q = params.get("q");
  return (
    <>
      <Filtered
        title={found === undefined ? titleOf(events, filters) : count(found, "event")}
        tabs={tabs}
        filters={results ? [] : filtersWith(filters, events, factions)}
        others={[{ name: "q", words: !!q && `“${q}”` }]}
        search={<QuestSearch />}
        onReset={() => filterBy({ q: null, ...noFilters })}
        whole={
          <>
            <ChooseEra />
            <TakeAlong name="events" table="Events" />
          </>
        }
      >
        {results || (
          <Answer of="events">
            <List filters={filters} faction={faction} />
          </Answer>
        )}
      </Filtered>
      {/* The server has sent the list, and not what a search finds. */}
      <PageSeo {...viewSeo.events} isThere={!!results} />
    </>
  );
}

const titleOf = (events: EventRow[] | undefined, filters: EventFilters) =>
  events ? countOf(chosenOf(events, filters).possible.length, events.length, "events") : "Events";

function filtersWith(filters: EventFilters, events: EventRow[] | undefined, factions: Ref[] = []): Filter[] {
  const howMany = (change: (value: string) => Partial<EventFilters>) =>
    events && ((value: string) => chosenOf(events, { ...filters, ...change(value) }).possible.length);
  return [
    {
      name: "stays",
      title: "Gain",
      options: [{ value: "1", name: "Permanent", words: "Permanent gain" }],
      count: howMany(() => ({ stays: true })),
    },
    {
      name: "takes",
      title: "Negative effect",
      options: [{ value: "1", name: "Any", words: "Negative effect" }],
      count: howMany(() => ({ takes: true })),
    },
    {
      name: "faction",
      title: "Faction",
      note: "Only events available to it",
      options: factions.map((faction) => ({ value: faction.key, name: faction.name, icon: <Emblem faction={faction} /> })),
      count: howMany((faction) => ({ faction })),
    },
  ];
}

function List({ filters, faction }: { filters: EventFilters; faction?: Ref }) {
  const { filterBy } = useAddress();
  const { events } = use(load<EventsAnswer>("/events"));
  usePlaceOfAddress(true);
  const { possible, never } = chosenOf(events, filters);
  const headingOf = (moment: string, amount: number, without: Ref[] = []) => (
    <GroupHeading
      title={<span className={styles.moment}>{moment}</span>}
      amount={amount}
      note={without.length > 0 && `Not for ${theFactions(without)}, unless noted`}
    />
  );
  const groups = groupsOfEvents(possible).map(({ moment, events }) => {
    // For who has chosen a faction the rows stand apart.
    const without = filters.faction ? [] : usuallyWithout(events);
    return {
      id: moment ?? "others",
      heading: headingOf(moment ? momentInWords({ moment }) : "Other occasions", events.length, without),
      rows: events.map((event) => ({ event, faction, without, saysMoment: !moment })),
    };
  });
  const last = {
    id: "never",
    heading: headingOf(`Not available to ${faction ? `the ${faction.name}` : "this faction"}`, never.length),
    rows: never.map((event) => ({ event, saysMoment: true })),
  };
  return (
    <>
      <PageIsThere />
      <EventTable
        groups={never.length > 0 ? [...groups, last] : groups}
        empty={<NothingFound question="" onWithoutFilters={() => filterBy(noFilters)} />}
      />
    </>
  );
}
