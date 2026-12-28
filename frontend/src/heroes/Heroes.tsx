import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { FactionDot } from "@/game/FactionDot";
import { yieldsToChoose } from "@/game/helpsWith";
import { HelpsWithButtons } from "@/game/HelpsWithButtons";
import type { HeroesAnswer } from "@/game/heroTypes";
import { WithoutRow } from "@/game/WithoutRow";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { HowItWorks } from "@/parts/HowItWorks";
import { Inspector } from "@/parts/Inspector";
import { sorted, sortingFrom } from "@/parts/sorted";
import page from "@/parts/TablePage.module.css";
import { usePanel } from "@/parts/usePanel";
import { NothingFound, type ListTab } from "@/game/NothingFound";
import { heroColumns } from "./columns";
import { HeroFilters } from "./HeroFilters";
import { HeroInspector } from "./HeroInspector";
import { findHeroes, groupsOf, helpsFrom, heroesFor, inPageOrder, noFilters, type HeroGroup, type KnownHero } from "./heroList";
import { EveryClass } from "./EveryClass";
import styles from "./Heroes.module.css";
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

  const sorting = sortingFrom(params.get("sort"));
  const columns = heroColumns({ ...answer, heroes, faction, foundIn: result.foundIn, helps, onOpen: ({ key }) => panel.open(key) });
  const groups = groupsOf(sorted(inPageOrder(result.found, faction), columns, sorting), faction);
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
          groups={result.found.length > 0 ? rowGroups(groups, own) : undefined}
          rowKey={(hero) => hero.ref.key}
          sorting={sorting}
          onSort={sort}
          openKey={shown?.ref.key}
          empty={isThere ? <Nobody heroes={heroes} tabs={tabs} /> : "Loading heroes"}
        />
        {panel.isOpen && (
          <Inspector
            label="Hero inspector"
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
function rowGroups(groups: HeroGroup[], own: HeroGroup | undefined): RowGroup<KnownHero>[] {
  return [
    ...groups
      .filter((group) => group.heroes.length > 0 || group === own)
      .map((group) => ({ id: group.id, rows: group.heroes, heading: <GroupHeading {...group} /> })),
    {
      id: "not-listed",
      rows: [],
      heading: "A few more heroes come only from quests. The game's files mark them as internal, so they are not listed.",
    },
  ];
}

function GroupHeading({ title, note, faction, heroes }: HeroGroup) {
  const missing = useMissing();
  return (
    <>
      {faction && <FactionDot faction={faction} />}
      <strong className={styles.group}>{title}</strong> {heroes.length}
      {note && ` ${note}`}
      {heroes.length === 0 && ` · ${missing ? `no ${missing}` : "none"} among them`}
    </>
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
