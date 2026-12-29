import { useDeferredValue, useMemo, useRef } from "react";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { viewSeo } from "@/components/Seo/routeSeo";
import { AboutAmounts } from "@/game/AboutAmounts";
import type { EffectRow, EffectsAnswer } from "@/game/codexTypes";
import { allOfKind, oneOf } from "@/game/kinds";
import { useExtraOrFailure } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { Opened } from "@/game/Opened";
import { SearchNotes } from "@/game/SearchNotes";
import { TakeAlong } from "@/game/TakeAlong";
import { Waiting } from "@/game/Waiting";
import { WithoutRow } from "@/game/WithoutRow";
import { countOf } from "@/parts/countOf";
import { DataTable } from "@/parts/DataTable";
import type { Filter } from "@/parts/Filtered";
import { Switch } from "@/parts/Switch";
import { SearchBox } from "@/parts/Toolbar";
import { useLater } from "@/parts/useLater";
import { useMarks } from "@/parts/useMarks";
import { useOpened } from "@/parts/useOpened";
import { CodexFrame } from "../CodexFrame";
import { groupNames } from "../lists";
import { effectColumns } from "./effectColumns";
import { doing, filtersOf, found, groups as allGroups, inGroups, noEffectFilters, owners, passes } from "./effectList";
import { Icons } from "./Icons";
import { useOpenGroups } from "./useOpenGroups";
import styles from "./EffectsPage.module.css";

const path = "/effects";
// What an open row says: most readers look at the list first.
const loadDetails = () => import("../entry/EntryInRow");
const nothingYet: EffectRow[] = [];

/** All abilities and statuses in one list, because a player who sees an icon cannot know which of the two it is. */
export default function EffectsPage() {
  const { params, adjust, go, filterBy } = useAddress();
  const answer = useExtraOrFailure<EffectsAnswer>(path).answer;
  const rows = answer?.effects ?? nothingYet;
  // Letters come first, and then the many rows.
  const query = useDeferredValue(params.toString());
  const filters = useMemo(() => filtersOf(new URLSearchParams(query)), [query]);
  const result = useMemo(() => found(rows, filters), [rows, filters]);
  const groups = useMemo(() => inGroups(result.found), [result]);
  const { isOpen, toggle } = useOpenGroups(filters, groups[0]?.group);
  const opened = useOpened(answer && rows);
  const { shown, gone } = opened;
  const Details = useLater(loadDetails, answer !== undefined)?.EntryInRow;
  const place = useRef<HTMLDivElement>(null);
  useMarks(place, filters.question);

  const { question, kind, group } = filters;
  const title = group ? groupNames[group] : kind ? allOfKind(kind) : "Abilities and statuses";
  const all = rows.filter((row) => (!kind || passes.kind(row, kind)) && (!group || passes.group(row, group))).length;
  const placeName = question ? `“${question}”` : title;
  const areIcons = params.get("show") === "icons";
  const isAnyFilterOn = !!filters.does || !!filters.who || filters.isNegative || !!kind || !!group;
  const empty = answer ? (
    <NothingFound
      question={question}
      onWithoutFilters={isAnyFilterOn && (result.more > 0 || !question) ? () => filterBy(noEffectFilters) : undefined}
    />
  ) : (
    <Waiting path={path} of="abilities and statuses" />
  );
  const headings = groups.map(({ group, rows }) => ({
    group,
    rows,
    heading: (
      <button className={styles.fold} aria-expanded={isOpen(group)} onClick={() => toggle(group)}>
        {groupNames[group]} <small>{rows.length}</small>
      </button>
    ),
  }));
  const isInTable = !!shown && result.found.includes(shown) && isOpen(shown.group);
  return (
    <main className="page">
      <PageSeo {...viewSeo.effects} />
      <PlaceName value={placeName}>
        <CodexFrame
          title={answer ? countOf(result.found.length, all, title.toLowerCase()) : title}
          nav={{ here: kind || group ? title : undefined }}
          box={
            <SearchBox
              label="Search abilities and statuses"
              example="Name or effect: against Flying"
              value={params.get("q") ?? ""}
              onChange={(q) => filterBy({ q })}
            />
          }
          filters={effectFilters(rows, params)}
          isWaiting={!answer}
          onReset={() => filterBy(noEffectFilters)}
          whole={
            <>
              <Switch isOn={areIcons} onToggle={() => adjust({ show: areIcons ? null : "icons", open: null })}>
                Only icons
              </Switch>
              {!areIcons && <TakeAlong name="abilities-and-statuses" table={title} />}
            </>
          }
        >
          {answer && (
            <SearchNotes
              result={result}
              inside="with these filters"
              all="abilities and statuses"
              onShowMore={() => go({ ...noEffectFilters, q: params.get("q") })}
            />
          )}
          <div ref={place} className={styles.list}>
            {areIcons && groups.length > 0 ? (
              headings.map(({ group, heading, rows }) => (
                <section key={group}>
                  <h2>{heading}</h2>
                  {isOpen(group) && <Icons rows={rows} />}
                </section>
              ))
            ) : (
              <DataTable
                label={title}
                columns={effectColumns((row) => opened.open(row.ref.key))}
                rows={result.found}
                groups={headings.map(({ group, heading, rows }) => ({ id: group, heading, rows: isOpen(group) ? rows : nothingYet }))}
                rowKey={({ ref }) => ref.key}
                hasKeys
                openKey={shown?.ref.key}
                opened={
                  Details && (
                    <Opened kind={shown ? oneOf(shown.ref.kind) : "Entry"} opened={opened} inPlaces={2}>
                      {shown && (
                        <Details
                          key={shown.ref.key}
                          thing={shown.ref}
                          list={placeName}
                          above={isInTable ? { names: [], saysNever: true } : undefined}
                        />
                      )}
                      {gone && <WithoutRow key={gone} thing={gone} />}
                    </Opened>
                  )
                }
                empty={empty}
              />
            )}
          </div>
          <AboutAmounts things={rows} />
        </CodexFrame>
      </PlaceName>
    </main>
  );
}

function effectFilters(rows: EffectRow[], params: URLSearchParams): Filter[] {
  const { kind, group } = filtersOf(params);
  const filter = (name: keyof typeof passes, title: string, options: Filter["options"], more?: Partial<Filter>): Filter => {
    let others: EffectRow[] | undefined;
    const count = (value: string) => {
      const without = new URLSearchParams(params);
      without.delete(name);
      others ??= found(rows, filtersOf(without)).found;
      return others.filter((row) => passes[name](row, value)).length;
    };
    return { name, title, options, count, ...more };
  };
  return [
    filter("kind", "Kind", (["ability", "status"] as const).map((value) => ({ value, name: allOfKind(value) })), { isInTitle: !group || undefined }),
    filter("group", "Group", allGroups.map((value) => ({ value, name: groupNames[value] })), { isInTitle: true }),
    // The file has these words only for abilities, and calls only statuses bad.
    ...(kind === "status" ? [] : [filter("does", "Ability effect", Object.entries(doing).map(([value, name]) => ({ value, name })))]),
    filter("who", "Source", owners.map((value) => ({ value, name: allOfKind(value) }))),
    ...(kind === "ability" ? [] : [filter("negative", "Status", [{ value: "1", name: "Only negative" }])]),
  ];
}
