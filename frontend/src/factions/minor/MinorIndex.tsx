import { use } from "react";
import { PageIsThere } from "@/components/Seo/PageSeo";
import type { FactionsAnswer } from "@/game/factionTypes";
import { load, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { otherMealsInWords, workInWords } from "@/game/populationWords";
import { SearchNotes } from "@/game/SearchNotes";
import { countOf } from "@/parts/countOf";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { Rows } from "../Rows";
import { ForMyFaction, ListNote, NothingSays, SearchedList } from "../SearchedList";
import { isAmong, usualOf } from "../words";
import { CountsItsOwn } from "./CountsItsOwn";
import { findMinorFactions } from "./minorList";
import { MinorTable } from "./MinorTable";
import { stagesOf } from "./stages";
import { needsInWords, noSlotYet, withWhom } from "./words";

/** The minor factions in one table, with what each of them gives. */
export function MinorIndex() {
  const all = useExtra<FactionsAnswer>("/factions")?.minor;
  return (
    <SearchedList
      of="minor factions"
      label="Search minor factions and what they give"
      example="Names and what they give: Dust"
      count={(question) => all && countOf(findMinorFactions(all, question).found.length, all.length, "minor factions")}
    >
      {(question, onReset) => <MinorFactions question={question} onReset={onReset} />}
    </SearchedList>
  );
}

function MinorFactions({ question, onReset }: { question: string; onReset: () => void }) {
  const answer = use(load<FactionsAnswer>("/factions"));
  const [{ faction: mine }] = useMyGame();
  const { major, minor, winningOver, sameForAll } = answer;
  const result = findMinorFactions(minor, question);
  const peoples = minor.flatMap(({ populations }) => populations);
  const myMeal = winningOver.otherMeals.find((meal) => meal.faction.key === mine?.key);
  const need = usualOf(peoples.flatMap((people) => needsInWords(people, myMeal) ?? []));
  const work = workInWords(peoples);
  const stages = sameForAll.joining ? stagesOf({ joining: sameForAll.joining, winningOver, factions: major.map(({ ref }) => ref) }) : [];
  return (
    <>
      <PageIsThere />
      <SearchNotes result={result} inside="" all="minor factions" onShowMore={onReset} />
      {stages.length > 0 && (
        <HowItWorks title={`What it takes to get one, the same for all ${minor.length}`}>
          {stages.map(({ title, note, rows }) => (
            <Part key={title} title={note ? `${title} ${note}` : title}>
              <Rows rows={rows} />
            </Part>
          ))}
        </HowItWorks>
      )}
      {mine && <WhatIsClosed faction={mine} answer={answer} />}
      <ListNote>
        {[need && `Each of their people ${need}${withWhom(myMeal)}.`, !mine && otherMealsInWords(winningOver.otherMeals), work]
          .filter(Boolean)
          .join(" ")}{" "}
        {winningOver.countsItsOwn && <CountsItsOwn words={winningOver.countsItsOwn} />}
      </ListNote>
      {result.found.length > 0 ? (
        <MinorTable answer={answer} found={result.found} faction={mine} />
      ) : (
        <NothingSays question={question} onReset={onReset} />
      )}
    </>
  );
}

/** What the faction of the reader cannot do with any of them. */
function WhatIsClosed({ faction, answer: { major, winningOver, sameForAll } }: { faction: Named; answer: FactionsAnswer }) {
  const me = major.find(({ ref }) => ref.key === faction.key)?.ref;
  if (!me) return null;
  const [noBribe, noParley] = [winningOver.cannotBribe, winningOver.cannotParley].map((some) => isAmong(some, me));
  const closed = [
    sameForAll.joining && !isAmong(sameForAll.joining.populationFor, me) && "Other people cannot live in your cities.",
    noBribe && noParley ? "You can neither bribe nor parley." : noBribe ? "You cannot bribe." : noParley && "You cannot parley.",
    noSlotYet(winningOver.protectorateSlots, me),
  ].filter(Boolean);
  return closed.length > 0 && <ForMyFaction faction={me}>{closed.join(" ")}</ForMyFaction>;
}
