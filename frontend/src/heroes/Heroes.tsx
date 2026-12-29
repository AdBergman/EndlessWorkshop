import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Amounts } from "@/game/AboutAmounts";
import { Emblem } from "@/game/Emblem";
import type { HeroesAnswer } from "@/game/heroTypes";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import { ThingLink } from "@/game/ThingLink";
import { WithoutRow } from "@/game/WithoutRow";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Explained, Notes } from "@/parts/HowItWorks";
import { Opened } from "@/parts/Opened";
import { sorted, sortingFrom } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { useLater } from "@/parts/useLater";
import { phone, useMedia } from "@/parts/useMedia";
import { useOpened } from "@/parts/useOpened";
import { heroColumns } from "./columns";
import { EveryClass } from "./EveryClass";
import styles from "./HeroDetails.module.css";
import { HeroFilters } from "./HeroFilters";
import { findHeroes, groupsOf, helpsFrom, heroesFor, inPageOrder, noFilters, type HeroGroup, type KnownHero } from "./heroList";
import { HowHeroesWork } from "./HowHeroesWork";
import { NotListed } from "./NotListed";
import { PanelLinks } from "./PanelLinks";
import { heroRows } from "./taken";
import { ownLinesOf } from "./words";

// What an open row says: most readers look at the list first.
const loadDetails = () => import("./HeroDetails");

interface HeroesProps {
  answer: HeroesAnswer;
  /** False while the answer is on the way. */
  isThere: boolean;
  tabs: ListTab[];
}

/** Whom to take: every hero, in groups by how the chosen faction gets them. */
export function Heroes({ answer, isThere, tabs }: HeroesProps) {
  const { params, adjust } = useAddress();
  const { heroes, factions, faction, result } = heroesFor(answer, params);
  const helps = helpsFrom(params);
  const opened = useOpened(isThere ? heroes : undefined);
  const { shown, gone } = opened;
  const Details = useLater(loadDetails, isThere)?.HeroDetails;
  const onPhone = useMedia(phone);

  const sorting = sortingFrom(params.get("sort"));
  // Who sorts all of them looks for the best of all, not of each faction.
  const isOneList = sorting !== undefined && !faction;
  const columns = heroColumns({
    ...answer,
    heroes,
    faction,
    isInItsGroup: (hero) => !isOneList && (faction ? hero.faction?.key === faction.key : hero.faction?.kind !== "minorFaction"),
    foundIn: result.foundIn,
    helps,
    onByFaction: isOneList ? () => adjust({ sort: null }) : undefined,
    onOpen: ({ key }) => opened.open(key),
  });
  const inOrder = sorted(inPageOrder(result.found, faction, helps), columns, sorting);
  const groups = groupsOf(inOrder, faction);
  const own = faction && groups[0];
  const rows = isOneList ? inOrder : groups.flatMap((group) => group.heroes);

  return (
    <HeroFilters
      answer={answer}
      heroes={heroes}
      factions={factions}
      faction={faction}
      result={isThere ? result : undefined}
      tabs={tabs}
      own={own && { name: own.title, amount: own.heroes.length }}
      whole={<TakeAlong name="heroes" table="Heroes" rows={() => heroRows(rows, answer.attributes, faction)} />}
    >
      <DataTable
        label="Heroes"
        columns={columns}
        rows={rows}
        groups={rows.length > 0 && !isOneList ? rowGroups(groups, own, onPhone) : undefined}
        rowKey={(hero) => hero.ref.key}
        hasKeys
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={shown?.ref.key}
        opened={
          Details && (
            <Opened kind="Hero" opened={opened} inPlaces={3} className={styles.details}>
              <PanelLinks>
                {shown && <Details hero={shown} heroes={heroes} answer={answer} outsideFilters={!result.found.includes(shown)} />}
                {gone && <WithoutRow key={gone} thing={gone} more={NotListed} />}
              </PanelLinks>
            </Opened>
          )
        }
        empty={isThere ? <Nobody heroes={heroes} tabs={tabs} /> : "Loading heroes"}
      />
      {rows.length > 0 && (
        <Notes>
          <p>All numbers are for level 1 with starting gear.</p>
          <p>A Councilor works in any seat. An effect on Districts, Cities or Units counts for each one.</p>
          {answer.rules.havenLevel !== null && <p>A Hero needs level {answer.rules.havenLevel} to build a Haven.</p>}
          <p>A few more Heroes come only from quests. The game's data marks them as internal, so they are not listed.</p>
        </Notes>
      )}
      {isThere && (
        <Explained id="heroes" title="How Heroes work">
          <HowHeroesWork {...answer} />
          <Amounts things={thingsOf(answer)} />
        </Explained>
      )}
    </HeroFilters>
  );
}

/** All that says an amount on this page. The attributes begin with words that they share. */
const thingsOf = ({ skills, traits, abilities, attributes }: HeroesAnswer) => [
  ...skills,
  ...traits,
  ...abilities,
  ...attributes.map(({ ref, text = [], really }) => ({ ref, effects: [{ text: ownLinesOf(text, attributes.map((other) => other.text ?? [])), really }] })),
];

/** Only the group of the chosen faction stays when the filters empty it: that is an answer too. */
const rowGroups = (groups: HeroGroup[], own: HeroGroup | undefined, onPhone: boolean): RowGroup<KnownHero>[] =>
  groups
    .filter((group) => group.heroes.length > 0 || group === own)
    .map(({ note, ...group }) => ({
      id: group.id,
      rows: group.heroes,
      heading: <Heading {...group} note={onPhone ? undefined : note} />,
      // There the heading has room for one line only.
      under: onPhone && note,
    }));

function Heading({ title, note, faction, heroes }: HeroGroup) {
  const missing = useMissing();
  const nobody = heroes.length === 0 && `${missing ? `no ${missing}` : "none"} among them`;
  return (
    <GroupHeading
      title={
        faction ? (
          <>
            <Emblem faction={faction} /> <ThingLink thing={faction} />
          </>
        ) : (
          title
        )
      }
      amount={heroes.length}
      note={nobody || note}
    />
  );
}

/** What nobody is, when only one filter can be the reason: "Archer". */
function useMissing(): string | undefined {
  const { params } = useAddress();
  const on = ["q", "class", "council", "way", "helps", "where", "with"].filter((name) => params.get(name));
  return on.length === 1 && (on[0] === "class" || on[0] === "council") ? (params.get(on[0]) ?? undefined) : undefined;
}

function Nobody({ heroes, tabs }: { heroes: KnownHero[]; tabs: ListTab[] }): ReactNode {
  const { params, filterBy } = useAddress();
  const [heroClass, council] = [params.get("class"), params.get("council")];
  if (!heroClass || !council || ["q", "way", "helps", "where", "with"].some((name) => params.get(name))) {
    const q = params.get("q") ?? "";
    const isHidden = findHeroes(heroes, new URLSearchParams({ q }), undefined).found.length > 0;
    // A faction hides nobody, so it stays.
    const withoutFilters = () => filterBy({ ...noFilters, q, faction: params.get("faction") });
    return <NothingFound one="hero" question={q} tabs={tabs} onWithoutFilters={isHidden ? withoutFilters : undefined} />;
  }
  return (
    <>
      No {heroClass} is {/^[aeiou]/i.test(council) ? "an" : "a"} {council}. <EveryClass />
    </>
  );
}
