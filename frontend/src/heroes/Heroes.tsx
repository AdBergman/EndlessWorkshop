import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { FactionDot } from "@/game/FactionDot";
import { yieldsToChoose } from "@/game/helpsWith";
import { HelpsWithButtons } from "@/game/HelpsWithButtons";
import type { HeroesAnswer } from "@/game/heroTypes";
import { WithoutRow } from "@/game/WithoutRow";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { HowItWorks } from "@/parts/HowItWorks";
import { Inspector } from "@/parts/Inspector";
import { sorted, sortingFrom } from "@/parts/sorted";
import page from "@/parts/TablePage.module.css";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanel } from "@/parts/usePanel";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import { heroColumns } from "./columns";
import { HeroFilters } from "./HeroFilters";
import { HeroInspector } from "./HeroInspector";
import { findHeroes, groupsOf, helpsFrom, heroesFor, inPageOrder, noFilters, type HeroGroup, type KnownHero } from "./heroList";
import { EveryClass } from "./EveryClass";
import { HowHeroesWork } from "./HowHeroesWork";
import { NotListed } from "./NotListed";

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
  const panel = usePanel(isThere ? heroes : undefined, false);
  const { shown } = panel;
  const openKey = params.get("open");
  const onPhone = useMedia(phone);

  const sorting = sortingFrom(params.get("sort"));
  const columns = heroColumns({ ...answer, heroes, faction, foundIn: result.foundIn, helps, onOpen: ({ key }) => panel.open(key) });
  const groups = groupsOf(sorted(inPageOrder(result.found, faction, helps), columns, sorting), faction);
  const own = faction && groups[0];
  const sort = (column: string) => adjust({ sort: sorting?.column === column && !sorting.down ? `-${column}` : column });

  return (
    <>
      <HeroFilters
        answer={answer}
        factions={factions}
        result={isThere ? result : undefined}
        own={own && { name: own.title, amount: own.heroes.length }}
      />
      <HowItWorks
        sentence="At level 1, with their own gear"
        title="How Heroes work"
        beside={<HelpsWithButtons kinds={yieldsToChoose} chosen={helps} onChoose={(kind) => adjust({ helps: kind })} />}
      >
        {isThere && <HowHeroesWork {...answer} />}
      </HowItWorks>
      <div className={`${page.workspace} ${panel.isOpen ? page.withPanel : ""}`}>
        <DataTable
          label="Heroes"
          columns={columns}
          rows={result.found}
          groups={result.found.length > 0 ? rowGroups(groups, own, onPhone) : undefined}
          rowKey={(hero) => hero.ref.key}
          sorting={sorting}
          onSort={sort}
          openKey={shown?.ref.key}
          empty={isThere ? <Nobody heroes={heroes} tabs={tabs} /> : "Loading heroes"}
        />
        {panel.isOpen && (
          <Inspector
            kind="Hero"
            shownKey={shown?.ref.key ?? ""}
            covering={panel.covering}
            openButton={panel.openButton}
            onBack={panel.onBack}
            onClose={panel.onClose}
          >
            {shown && <HeroInspector hero={shown} heroes={heroes} answer={answer} outsideFilters={!result.found.includes(shown)} />}
            {panel.isGone && openKey && <WithoutRow key={openKey} thing={openKey} more={NotListed} />}
          </Inspector>
        )}
      </div>
    </>
  );
}

/** Only the group of the chosen faction stays when the filters empty it: that is an answer too. */
function rowGroups(groups: HeroGroup[], own: HeroGroup | undefined, onPhone: boolean): RowGroup<KnownHero>[] {
  return [
    ...groups
      .filter((group) => group.heroes.length > 0 || group === own)
      .map(({ note, ...group }) => ({
        id: group.id,
        rows: group.heroes,
        heading: <Heading {...group} note={onPhone ? undefined : note} />,
        // There the heading has room for one line only.
        under: onPhone && note,
      })),
    {
      id: "not-listed",
      rows: [],
      heading: "A few more heroes come only from quests. The game's files mark them as internal, so they are not listed.",
    },
  ];
}

function Heading({ title, note, faction, heroes }: HeroGroup) {
  const missing = useMissing();
  const nobody = heroes.length === 0 && `${missing ? `no ${missing}` : "none"} among them`;
  return (
    <GroupHeading
      title={
        <>
          {faction && <FactionDot faction={faction} />}
          {title}
        </>
      }
      amount={heroes.length}
      note={nobody || note}
    />
  );
}

/** What nobody is, when only one filter can be the reason: "Archer". */
function useMissing(): string | undefined {
  const { params } = useAddress();
  const on = ["q", "class", "council", "way", "helps", "with"].filter((name) => params.get(name));
  return on.length === 1 && (on[0] === "class" || on[0] === "council") ? (params.get(on[0]) ?? undefined) : undefined;
}

function Nobody({ heroes, tabs }: { heroes: KnownHero[]; tabs: ListTab[] }): ReactNode {
  const { params, adjust } = useAddress();
  const [heroClass, council] = [params.get("class"), params.get("council")];
  if (!heroClass || !council || ["q", "way", "helps", "with"].some((name) => params.get(name))) {
    const q = params.get("q") ?? "";
    const isHidden = findHeroes(heroes, new URLSearchParams({ q }), undefined).found.length > 0;
    // A faction hides nobody, so it stays.
    const withoutFilters = () => adjust({ ...noFilters, q, faction: params.get("faction") });
    return <NothingFound one="hero" question={q} tabs={tabs} onWithoutFilters={isHidden ? withoutFilters : undefined} />;
  }
  return (
    <>
      No {heroClass} is {/^[aeiou]/i.test(council) ? "an" : "a"} {council}. <EveryClass />
    </>
  );
}
