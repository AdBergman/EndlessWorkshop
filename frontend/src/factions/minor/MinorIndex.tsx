import { use } from "react";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { FactionsAnswer } from "@/game/factionTypes";
import { FactionDot } from "@/game/FactionDot";
import { load, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { SearchNotes } from "@/game/SearchNotes";
import { countOf } from "@/parts/countOf";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { countPlace, thenToCount } from "@/parts/thenToCount";
import { SearchBox, Toolbar } from "@/parts/Toolbar";
import { Rows } from "../Rows";
import { usualOf, workInWords } from "../words";
import { CountsItsOwn } from "./CountsItsOwn";
import { findMinorFactions } from "./minorList";
import { MinorTable } from "./MinorTable";
import { stagesOf } from "./stages";
import { isAmong, needsInWords, noSlotYet, otherMealsInWords, withWhom } from "./words";
import styles from "./MinorIndex.module.css";

/** The minor factions in one table, with what each of them gives. */
export function MinorIndex() {
  const { params, adjust } = useAddress();
  const q = params.get("q") ?? "";
  const all = useExtra<FactionsAnswer>("/factions")?.minor;
  const reset = () => adjust({ q: null });
  return (
    <div className={styles.index}>
      <Toolbar>
        <SearchBox
          label="Search minor factions and what they give"
          example="Names and what they give: Dust"
          value={q}
          onChange={(typed) => adjust({ q: typed })}
        />
        <button className={`quiet ${styles.reset}`} onClick={reset}>
          Reset
        </button>
        <small {...countPlace} className={styles.count} aria-live="polite">
          {all && countOf(findMinorFactions(all, q).found.length, all.length, "minor factions")}
        </small>
      </Toolbar>
      <Answer of="minor factions">
        <MinorFactions question={q} onReset={reset} />
      </Answer>
    </div>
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
      <p className={styles.note}>
        {[need && `Each of their people ${need}${withWhom(myMeal)}.`, !mine && otherMealsInWords(winningOver.otherMeals), work]
          .filter(Boolean)
          .join(" ")}{" "}
        {winningOver.countsItsOwn && <CountsItsOwn words={winningOver.countsItsOwn} />}
      </p>
      {result.found.length > 0 ? (
        <MinorTable answer={answer} found={result.found} faction={mine} />
      ) : (
        <p className={styles.nothing}>
          Nothing in this table says “{question.trim()}”. <button onClick={() => thenToCount(onReset)}>Reset</button>
        </p>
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
  if (closed.length === 0) return null;
  return (
    <p className={styles.closed}>
      <FactionDot faction={me} /> <strong>{me.name}</strong>: {closed.join(" ")}
    </p>
  );
}
