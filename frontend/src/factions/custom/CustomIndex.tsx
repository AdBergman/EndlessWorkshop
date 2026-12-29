import { useMemo } from "react";
import { useAddress } from "@/app/useAddress";
import { PageIsThere } from "@/components/Seo/PageSeo";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { useExtraOrFailure } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { Opened } from "@/game/Opened";
import { SearchNotes } from "@/game/SearchNotes";
import { TakeAlong } from "@/game/TakeAlong";
import { Waiting } from "@/game/Waiting";
import { Filtered } from "@/parts/Filtered";
import { sortingFrom } from "@/parts/sorted";
import { phone, useMedia } from "@/parts/useMedia";
import { SearchBox } from "@/parts/Toolbar";
import { useOpened } from "@/parts/useOpened";
import { views, type ViewProps } from "../views";
import { HowItCounts } from "./HowItCounts";
import { LinkToRow } from "./LinkToRow";
import { costOf, hasBegun, leftInWords, ownFactionOf } from "./ownFaction";
import { PartDetails } from "./PartDetails";
import { findParts, groupsOf, isShown, takingOf } from "./partsForSale";
import { PartTable, tableName } from "./PartTable";
import { MoreThanAPlayerHas, StartAs, SumInView, ToSortOut, YourParts } from "./YourFaction";
import styles from "./YourFaction.module.css";

const path = "/custom-faction";
const shows: Record<string, string> = { mine: "Your parts", fitting: "Fitting parts" };
const noFilters = { q: null, group: null, show: null };

/** What a player can put a faction together from, what each part costs, and what the own one comes to. */
export function CustomIndex({ tabs }: ViewProps) {
  const { params, adjust, go, filterBy } = useAddress();
  const { answer } = useExtraOrFailure<CustomFactionAnswer>(path);
  const groups = useMemo(() => (answer ? groupsOf(answer) : []), [answer]);
  const parts = useMemo(() => groups.flatMap((group) => group.parts), [groups]);
  const opened = useOpened(answer && parts);
  const { shown, gone } = opened;

  const [question, only, show] = [params.get("q") ?? "", params.get("group"), params.get("show")];
  const own = answer ? ownFactionOf(answer, params) : { traits: [] };
  const cost = answer && costOf(answer, own);
  const result = findParts(groups, question);
  /** What is left with another choice of the group, or without one. */
  const leftIn = (group: string | null) => {
    const { parts: those = parts } = groups.find(({ id }) => id === group) ?? {};
    return result.found.map(({ part }) => part).filter((part) => those.includes(part) && (!cost || isShown(show, part, own, cost)));
  };
  const found = leftIn(only);
  const ofTheComputer = answer?.forTheComputer.find(({ key }) => key === gone);
  const hasFilters = !!only || !!show;
  const isBegun = hasBegun(params);
  // In the title line of a phone it would push the table down.
  const isPhone = useMedia(phone);
  const startAs = answer && !isBegun && <StartAs answer={answer} own={own} />;
  const amount = found.length < parts.length ? `${found.length} of ${parts.length} parts` : `${parts.length} parts`;
  return (
    <>
      <Filtered
        title={!cost ? views.custom.name : isBegun ? leftInWords(cost) : found.length < parts.length ? amount : `${amount}, ${answer.points} points`}
        left={isBegun ? amount : undefined}
        tabs={tabs}
        inLine={
          answer && (
            <LinkToRow parts={parts}>
              {isBegun ? (
                <>
                  <YourParts answer={answer} own={own} />
                  <ToSortOut answer={answer} own={own} />
                </>
              ) : (
                !isPhone && startAs
              )}
            </LinkToRow>
          )
        }
        search={
          <SearchBox
            label="Search parts by name or effect"
            example="Name or effect: Dust"
            short="Search"
            value={question}
            onChange={(q) => filterBy({ q })}
          />
        }
        filters={[
          {
            name: "group",
            title: "Kind",
            all: "All kinds",
            options: groups.map(({ id, title }) => ({ value: id, name: title })),
            count: (group) => leftIn(group).length,
          },
        ]}
        others={[
          { name: "show", words: show ? shows[show] : undefined },
          { name: "q", words: question && `“${question}”` },
        ]}
        onReset={() => filterBy(noFilters)}
        whole={<TakeAlong name="custom-faction" table={tableName} />}
      >
        {answer && <PageIsThere />}
        {answer && <SearchNotes result={result} inside="here" all="parts" onShowMore={() => go(noFilters)} />}
        <LinkToRow parts={parts}>
          <div className={styles.list}>
            {answer && isBegun && <SumInView answer={answer} own={own} />}
            {answer && <MoreThanAPlayerHas answer={answer} own={own} />}
            <PartTable
              answer={answer}
              groups={groups}
              shown={found}
              own={own}
              start={isPhone && startAs}
              onTake={(part) => adjust(takingOf(part, own))}
              sorting={sortingFrom(params.get("sort"))}
              onSort={(sort) => adjust({ sort })}
              openKey={shown?.ref.key}
              onOpen={opened.open}
              opened={
                <Opened kind="Part" opened={opened} inPlaces={2}>
                  {shown && <PartDetails key={shown.ref.key} part={shown} own={own} />}
                  {gone && (
                    <p>
                      {ofTheComputer
                        ? `${ofTheComputer.name} says how the AI plays a faction. These are the parts for a player.`
                        : "The part of this address is not in the game any more. These are all of today."}
                    </p>
                  )}
                </Opened>
              }
              empty={
                answer ? (
                  <NothingFound one="part" question={question} onWithoutFilters={hasFilters ? () => filterBy({ group: null, show: null }) : undefined} />
                ) : (
                  <Waiting path={path} of="parts" />
                )
              }
            />
          </div>
        </LinkToRow>
        {answer && <HowItCounts answer={answer} />}
      </Filtered>
    </>
  );
}
