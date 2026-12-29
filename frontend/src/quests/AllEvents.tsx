import { use, type ReactNode } from "react";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import PageSeo, { PageIsThere } from "@/components/Seo/PageSeo";
import { viewSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { Emblem } from "@/game/Emblem";
import type { EventRow, EventsAnswer } from "@/game/eventTypes";
import { load, useExtra } from "@/game/load";
import type { QuestsAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import { Filtered, type Filter } from "@/parts/Filtered";
import { GroupHeading } from "@/parts/GroupHeading";
import type { Tab } from "@/parts/Tabs";
import { TakeAlong } from "@/parts/TakeAlong";
import { chosenOf, filtersOf, groupsOfEvents, momentInWords, type EventFilters } from "./events";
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

/** All events, by what lets them come, with everything that their answers do. */
export function AllEvents({ tabs, results, found }: AllEventsProps) {
  const { params, filterBy } = useAddress();
  const events = useExtra<EventsAnswer>(results ? undefined : "/events")?.events;
  const factions = useExtra<QuestsAnswer>("/quests")?.stories.map(({ faction }) => faction);
  const filters = filtersOf(params);
  const faction = factions?.find(({ key }) => key === filters.faction);
  const q = params.get("q");
  const amount = results ? found : events && chosenOf(events, filters).possible.length;
  return (
    <>
      <Filtered
        title={titleOf(amount, results ? undefined : faction)}
        tabs={tabs}
        filters={results ? [] : filtersWith(filters, events, factions)}
        others={[{ name: "q", words: !!q && `“${q}”` }]}
        search={<QuestSearch />}
        onReset={() => filterBy({ q: null, faction: null, stays: null, takes: null })}
        whole={<TakeAlong name="events" table="Events" />}
      >
        {results || (
          <Answer of="events">
            <List filters={filters} faction={faction} />
          </Answer>
        )}
      </Filtered>
      <PageSeo {...viewSeo.events} isThere={false} />
    </>
  );
}

function filtersWith(filters: EventFilters, events: EventRow[] | undefined, factions: Ref[] = []): Filter[] {
  const howMany = (change: (value: string) => Partial<EventFilters>) =>
    events && ((value: string) => chosenOf(events, { ...filters, ...change(value) }).possible.length);
  return [
    {
      name: "stays",
      title: "Gives",
      options: [{ value: "1", name: "Something that stays", words: "Gives something that stays" }],
      count: howMany(() => ({ stays: true })),
    },
    {
      name: "takes",
      title: "Takes",
      options: [{ value: "1", name: "Something", words: "Takes something" }],
      count: howMany(() => ({ takes: true })),
    },
    {
      name: "faction",
      title: "Faction",
      note: "Who can get it",
      isInTitle: true,
      options: factions.map((faction) => ({ value: faction.key, name: faction.name, icon: <Emblem faction={faction} /> })),
      count: howMany((faction) => ({ faction })),
    },
  ];
}

function titleOf(amount: number | undefined, faction: Ref | undefined): string {
  if (amount === undefined) return "Events";
  return `${count(amount, "event")}${faction ? ` for the ${faction.name}` : ""}`;
}

function List({ filters, faction }: { filters: EventFilters; faction?: Ref }) {
  const { events } = use(load<EventsAnswer>("/events"));
  usePlaceOfAddress(true);
  const { possible, never } = chosenOf(events, filters);
  const headingOf = (moment: string, amount: number) => <GroupHeading title={<span className={styles.moment}>{moment}</span>} amount={amount} />;
  const groups = groupsOfEvents(possible).map(({ moment, events }) => ({
    id: moment ?? "others",
    heading: headingOf(moment ? capitalized(momentInWords({ moment })) : "On other occasions", events.length),
    rows: events.map((event) => ({ event, faction, saysMoment: !moment })),
  }));
  const last = {
    id: "never",
    heading: headingOf(`Never for ${faction ? `the ${faction.name}` : "this faction"}`, never.length),
    rows: never.map((event) => ({ event, saysMoment: true })),
  };
  return (
    <>
      <PageIsThere />
      <EventTable groups={never.length > 0 ? [...groups, last] : groups} />
    </>
  );
}
