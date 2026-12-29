import { useMemo } from "react";
import { useAddress } from "@/app/useAddress";
import { PageIsThere } from "@/components/Seo/PageSeo";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { useExtraOrFailure } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { SearchNotes } from "@/game/SearchNotes";
import { Waiting } from "@/game/Waiting";
import { Filtered } from "@/parts/Filtered";
import { Opened } from "@/parts/Opened";
import { sortingFrom } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { SearchBox } from "@/parts/Toolbar";
import { useOpened } from "@/parts/useOpened";
import { views, type ViewProps } from "../views";
import { HowItCounts } from "./HowItCounts";
import { LinkToRow } from "./LinkToRow";
import { costOf, ownFactionOf } from "./ownFaction";
import { PartDetails } from "./PartDetails";
import { findParts, groupsOf, isShown, takingOf } from "./partsForSale";
import { PartTable, tableName } from "./PartTable";
import { StartAs, YourFaction } from "./YourFaction";

const path = "/custom-faction";
const shows: Record<string, string> = { mine: "What you have", fitting: "What fits" };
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
  return (
    <>
      <Filtered
        title={!answer ? views.custom.name : found.length < parts.length ? `${found.length} of ${parts.length} parts` : `${parts.length} parts for ${answer.points} points`}
        tabs={tabs}
        inLine={answer && <StartAs answer={answer} own={own} />}
        search={
          <SearchBox
            label="Search parts and what they do"
            example="Names and what they do: Dust"
            value={question}
            onChange={(q) => filterBy({ q })}
          />
        }
        filters={[
          {
            name: "group",
            title: "What it is",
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
          <PartTable
            answer={answer}
            groups={groups}
            shown={found}
            own={own}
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
                      ? `${ofTheComputer.name} says how the computer plays a faction. These are the parts for a player.`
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
        </LinkToRow>
        {answer && <HowItCounts answer={answer} />}
      </Filtered>
      {answer && (
        <LinkToRow parts={parts}>
          <YourFaction answer={answer} own={own} />
        </LinkToRow>
      )}
    </>
  );
}
