import { use } from "react";
import { titleOfRow } from "@/app/titles";
import { useAddress } from "@/app/useAddress";
import { PageIsThere } from "@/components/Seo/PageSeo";
import { TabTitle } from "@/components/Seo/TabTitle";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import { load, useExtra } from "@/game/load";
import { SearchNotes } from "@/game/SearchNotes";
import { allOf } from "@/game/words";
import { countOf } from "@/parts/countOf";
import { thenToCount } from "@/parts/thenToCount";
import { TitleLine } from "@/parts/TitleLine";
import { ListNote, NothingSays, SearchedList } from "../SearchedList";
import { views, type ViewProps } from "../views";
import { ChosenAffinity } from "./ChosenAffinity";
import { OtherChoices } from "./OtherChoices";
import { costOf, isShown, ownFactionOf } from "./ownFaction";
import { LinkToRow, TraitTable } from "./TraitTable";
import { findTraits, leftForTraits, rangeOf, traitsOf } from "./words";
import { SumBar, YourFaction } from "./YourFaction";

/** What a player can put a faction together from, and what each part costs. */
export function CustomIndex({ tabs }: ViewProps) {
  const answer = useExtra<CustomFactionAnswer>("/custom-faction");
  const { params } = useAddress();
  return (
    <>
    <TitleLine title={views.custom.name} tabs={tabs} />
    <SearchedList
      of="traits"
      label="Search traits and what they do"
      example="Names and what they do: Dust"
      filter="show"
      count={(question) => answer && countOf(shownOf(answer, params, findTraits(answer, question).found).length, traitsOf(answer).length, "traits")}
    >
      {(question, onReset) => <Custom question={question} onReset={onReset} />}
    </SearchedList>
    </>
  );
}

/** Those that the filter of the address leaves. */
function shownOf(answer: CustomFactionAnswer, params: URLSearchParams, found: TraitForSale[]): TraitForSale[] {
  const own = ownFactionOf(answer, params);
  const { left } = costOf(answer, own);
  return found.filter((choice) => isShown(params.get("show"), choice, own, left));
}

function Custom({ question, onReset }: { question: string; onReset: () => void }) {
  const answer = use(load<CustomFactionAnswer>("/custom-faction"));
  const { params } = useAddress();
  const own = ownFactionOf(answer, params);
  const { points, affinities, rosters, battleAffinities, forTheComputer } = answer;
  const openKey = params.get("open");
  const result = findTraits(answer, question);
  const shown = shownOf(answer, params, result.found);
  const traits = traitsOf(answer);
  const refs = traits.map(({ trait }) => trait);
  const opened = refs.find(({ ref }) => ref.key === openKey);
  const ofTheComputer = forTheComputer.find(({ key }) => key === openKey);
  const givingBack = traits.filter((one) => one.points < 0).map(({ trait }) => trait.ref.name);
  const price = (parts: { points: number }[]) => rangeOf(parts.map((part) => part.points));
  return (
    <>
      <PageIsThere />
      {opened && <TabTitle title={titleOfRow(opened, refs)} />}
      <SearchNotes result={result} inside="" all="traits" onShowMore={onReset} />
      {openKey && !opened && (
        <ListNote>
          <strong>
            {ofTheComputer ? `${ofTheComputer.name} says how the computer plays a faction.` : "The trait of this address is not in the game any more."}
          </strong>{" "}
          {ofTheComputer ? "These are the traits for a player." : "These are all of today."}
        </ListNote>
      )}
      <ListNote>
        <strong>
          Custom faction: {points} points. An affinity costs {price(affinities)}, Units {price(rosters)}, a Battle Affinity{" "}
          {price(battleAffinities)}.
        </strong>{" "}
        If the game counts them all, {leftForTraits(answer)} points are left for traits. Not yet seen in the game. A drawback costs points too.
        {givingBack.length > 0 && ` Only ${allOf(givingBack)} gives points back.`}
      </ListNote>
      <OtherChoices answer={answer} />
      <LinkToRow openKey={openKey} traits={refs.map(({ ref }) => ref)}>
        <YourFaction answer={answer} own={own} />
        {own.affinity && <ChosenAffinity affinity={own.affinity} traits={own.traits} answer={answer} />}
        {result.found.length === 0 ? (
          <NothingSays question={question} onReset={onReset} />
        ) : shown.length === 0 ? (
          <ListNote>
            {params.get("show") === "mine" ? "No trait of yours is here." : "Nothing here fits, by our count."}{" "}
            <button onClick={() => thenToCount(onReset)}>Show all</button>
          </ListNote>
        ) : (
          <TraitTable answer={answer} found={shown} own={own} openKey={openKey} />
        )}
      </LinkToRow>
      <SumBar answer={answer} own={own} />
    </>
  );
}
