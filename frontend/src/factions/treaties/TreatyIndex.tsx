import { use } from "react";
import { titleOfRow } from "@/app/titles";
import { useAddress } from "@/app/useAddress";
import { PageIsThere } from "@/components/Seo/PageSeo";
import { TabTitle } from "@/components/Seo/TabTitle";
import type { TreatiesAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { load, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { SearchNotes } from "@/game/SearchNotes";
import { numberInWords } from "@/game/words";
import { countOf } from "@/parts/countOf";
import { ForMyFaction, ListNote, NothingSays, SearchedList } from "../SearchedList";
import { canBeDeclaredTo, findTreaties, whyNever } from "./treatyList";
import { TreatyTable } from "./TreatyTable";
import { closedInWords, discountsInWords, forEveryPrice, sharedByPrices } from "./words";

/** What two empires can agree on, or declare to each other. Everything stands in the row. */
export function TreatyIndex() {
  const all = useExtra<TreatiesAnswer>("/treaties");
  return (
    <SearchedList
      of="treaties"
      label="Search treaties and what they do"
      example="Names and what they do: Science"
      count={(question) => all && countOf(findTreaties(all, question).found.length, all.treaties.length, "treaties")}
    >
      {(question, onReset) => <Treaties question={question} onReset={onReset} />}
    </SearchedList>
  );
}

function Treaties({ question, onReset }: { question: string; onReset: () => void }) {
  const answer = use(load<TreatiesAnswer>("/treaties"));
  const { params } = useAddress();
  const [{ faction: mine }] = useMyGame();
  const { treaties, discounts } = answer;
  const openKey = params.get("open");
  const result = findTreaties(answer, question);
  const never = treaties.filter((treaty) => whyNever(treaty, mine).length > 0);
  const { changes, most, paidIn } = sharedByPrices(treaties);
  const cheaper = discountsInWords(discounts, treaties);
  const opened = treaties.find(({ ref }) => ref.key === openKey);
  return (
    <>
      <PageIsThere />
      {opened && <TabTitle title={titleOfRow(opened, treaties)} />}
      <SearchNotes result={result} inside="" all="treaties" onShowMore={onReset} />
      {openKey && !treaties.some(({ ref }) => ref.key === openKey) && (
        <ListNote>
          <strong>The treaty of this address is not in the game any more.</strong> These are all of today.
        </ListNote>
      )}
      {mine && never.length > 0 && (
        <ForMyFaction faction={mine}>
          {closedInWords(treaties.length, never.length, never.filter((treaty) => canBeDeclaredTo(treaty, mine)).length)}
        </ForMyFaction>
      )}
      <ListNote>
        Prices at Normal speed, before discounts, at a public opinion of 0. In a price, public opinion is what your people think of the other empire.{" "}
        {changes.length > 0 && <strong>{changes.map(forEveryPrice).join(" ")} </strong>}
        {most !== undefined && `At Normal speed none goes above ${numberInWords(most)} ${paidIn}. `}
        {cheaper.length > 0 && (
          <>
            <GameText text={cheaper} />.
          </>
        )}
      </ListNote>
      {result.found.length > 0 ? (
        <TreatyTable answer={answer} found={result.found} sharedChanges={changes} faction={mine} openKey={openKey} />
      ) : (
        <NothingSays question={question} onReset={onReset} />
      )}
    </>
  );
}
