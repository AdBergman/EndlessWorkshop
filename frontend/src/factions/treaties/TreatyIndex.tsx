import { use } from "react";
import { useAddress } from "@/app/useAddress";
import type { TreatiesAnswer } from "@/game/factionTypes";
import { load, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { SearchNotes } from "@/game/SearchNotes";
import { countOf } from "@/parts/countOf";
import { ForMyFaction, ListNote, NothingSays, SearchedList } from "../SearchedList";
import { numberInWords } from "../words";
import { findTreaties, whyNever } from "./treatyList";
import { TreatyTable } from "./TreatyTable";
import { forEveryPrice, sharedByPrices } from "./words";

/** What two empires can agree on, or declare to each other. Everything stands in the row. */
export function TreatyIndex() {
  const all = useExtra<TreatiesAnswer>("/treaties")?.treaties;
  return (
    <SearchedList
      of="treaties"
      label="Search treaties and what they do"
      example="Names and what they do: Science"
      count={(question) => all && countOf(findTreaties(all, question).found.length, all.length, "treaties")}
    >
      {(question, onReset) => <Treaties question={question} onReset={onReset} />}
    </SearchedList>
  );
}

function Treaties({ question, onReset }: { question: string; onReset: () => void }) {
  const answer = use(load<TreatiesAnswer>("/treaties"));
  const { params } = useAddress();
  const [{ faction: mine }] = useMyGame();
  const { treaties } = answer;
  const result = findTreaties(treaties, question);
  const never = treaties.filter((treaty) => whyNever(treaty, mine).length > 0).length;
  const { changes, most, paidIn } = sharedByPrices(treaties);
  return (
    <>
      <SearchNotes result={result} inside="" all="treaties" onShowMore={onReset} />
      {mine && never > 0 && (
        <ForMyFaction faction={mine}>
          {never} of the {treaties.length} treaties {never === 1 ? "is never for you. Its row is muted and says" : "are never for you. Their rows are muted and say"}{" "}
          why.
        </ForMyFaction>
      )}
      <ListNote>
        Prices at a public opinion of 0. {changes.length > 0 && <strong>{changes.map(forEveryPrice).join(" ")} </strong>}
        {most !== undefined && `None goes above ${numberInWords(most)} ${paidIn}. `}
        Public opinion here is what your people think of the other empire.
      </ListNote>
      {result.found.length > 0 ? (
        <TreatyTable answer={answer} found={result.found} sharedChanges={changes} faction={mine} openKey={params.get("open")} />
      ) : (
        <NothingSays question={question} onReset={onReset} />
      )}
    </>
  );
}
