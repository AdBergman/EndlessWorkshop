import { useAddress } from "@/app/useAddress";
import { PageIsThere } from "@/components/Seo/PageSeo";
import type { FactionsAnswer, MinorFactionLine } from "@/game/factionTypes";
import { useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { NothingFound } from "@/game/NothingFound";
import { otherMealsInWords, workInWords } from "@/game/populationWords";
import { SearchNotes } from "@/game/SearchNotes";
import { Waiting } from "@/game/Waiting";
import { WithoutRow } from "@/game/WithoutRow";
import { Filtered } from "@/parts/Filtered";
import { Explained, Notes, Part } from "@/parts/HowItWorks";
import { Opened } from "@/parts/Opened";
import { TakeAlong } from "@/parts/TakeAlong";
import { SearchBox } from "@/parts/Toolbar";
import { useOpened } from "@/parts/useOpened";
import { ForMyFaction } from "../ForMyFaction";
import { Rows } from "../Rows";
import type { ViewProps } from "../views";
import { isAmong, usualOf } from "../words";
import { CountsItsOwn } from "./CountsItsOwn";
import { MinorDetails } from "./MinorDetails";
import { findMinorFactions } from "./minorList";
import { MinorTable } from "./MinorTable";
import { stagesOf } from "./stages";
import { needsInWords, noSlotYet, withWhom } from "./words";

const path = "/factions";
const nothingYet: MinorFactionLine[] = [];
const noFilters = { q: null, temper: null };

/** The minor factions in one table, with what each of them gives. */
export function MinorIndex({ tabs }: ViewProps) {
  const { params, go, filterBy } = useAddress();
  const { answer } = useExtraOrFailure<FactionsAnswer>(path);
  const all = answer?.minor ?? nothingYet;
  const opened = useOpened(answer && all);
  const { shown, gone } = opened;
  const [question, temper] = [params.get("q") ?? "", params.get("temper")];
  const result = findMinorFactions(all, question, temper);
  const { found } = result;
  return (
    <Filtered
      title={!answer ? "Minor factions" : `${found.length < all.length ? `${found.length} of ${all.length}` : all.length} minor factions`}
      tabs={tabs}
      search={
        <SearchBox
          label="Search minor factions and what they give"
          example="Names and what they give: Dust"
          value={question}
          onChange={(q) => filterBy({ q })}
        />
      }
      filters={[
        {
          name: "temper",
          title: "How they meet strangers",
          options: (answer?.tempers ?? []).map(({ ref }) => ({ value: ref.key, name: ref.name })),
          count: (value) => findMinorFactions(all, question, value).found.length,
        },
      ]}
      others={[{ name: "q", words: question && `“${question}”` }]}
      onReset={() => filterBy(noFilters)}
      whole={<TakeAlong name="minor-factions" table="Minor factions" />}
    >
      {answer && <PageIsThere />}
      {answer && <WhatIsClosed answer={answer} />}
      {answer && <SearchNotes result={result} inside="here" all="minor factions" onShowMore={() => go({ temper: null })} />}
      <MinorTable
        answer={answer}
        found={found}
        openKey={shown?.ref.key}
        onOpen={opened.open}
        opened={
          <Opened kind="Minor faction" opened={opened} inPlaces={3}>
            {answer && shown && <MinorDetails key={shown.ref.key} line={shown} answer={answer} />}
            {gone && <WithoutRow key={gone} thing={gone} />}
          </Opened>
        }
        empty={
          answer ? (
            <NothingFound one="minor faction" question={question} onWithoutFilters={temper ? () => filterBy({ temper: null }) : undefined} />
          ) : (
            <Waiting path={path} of="minor factions" />
          )
        }
      />
      {answer && <SameForAll answer={answer} />}
    </Filtered>
  );
}

/** Under the table: what every one of them would say alike. */
function SameForAll({ answer: { major, minor, winningOver, sameForAll } }: { answer: FactionsAnswer }) {
  const [{ faction: mine }] = useMyGame();
  const peoples = minor.flatMap(({ populations }) => populations);
  const myMeal = winningOver.otherMeals.find((meal) => meal.faction.key === mine?.key);
  const need = usualOf(peoples.flatMap((people) => needsInWords(people, myMeal) ?? []));
  const stages = sameForAll.joining ? stagesOf({ joining: sameForAll.joining, winningOver, factions: major.map(({ ref }) => ref) }) : [];
  return (
    <>
      <Notes>
        {need && <p>{`Each of their people ${need}${withWhom(myMeal)}.`}</p>}
        <p>{[!mine && otherMealsInWords(winningOver.otherMeals), workInWords(peoples)].filter(Boolean).join(" ")}</p>
        {winningOver.countsItsOwn && (
          <p>
            <CountsItsOwn words={winningOver.countsItsOwn} />
          </p>
        )}
      </Notes>
      {stages.length > 0 && (
        <Explained id="joining" title={`What it takes to get one, the same for all ${minor.length}`}>
          {stages.map(({ title, note, rows }) => (
            <Part key={title} title={note ? `${title} ${note}` : title} isWide>
              <Rows rows={rows} />
            </Part>
          ))}
        </Explained>
      )}
    </>
  );
}

/** What the faction of the reader cannot do with any of them. */
function WhatIsClosed({ answer: { major, winningOver, sameForAll } }: { answer: FactionsAnswer }) {
  const [{ faction }] = useMyGame();
  const me = major.find(({ ref }) => ref.key === faction?.key)?.ref;
  if (!me) return null;
  const [noBribe, noParley] = [winningOver.cannotBribe, winningOver.cannotParley].map((some) => isAmong(some, me));
  const closed = [
    sameForAll.joining && !isAmong(sameForAll.joining.populationFor, me) && "Other people cannot live in your cities.",
    noBribe && noParley ? "You can neither bribe nor parley." : noBribe ? "You cannot bribe." : noParley && "You cannot parley.",
    noSlotYet(winningOver.protectorateSlots, me),
  ].filter(Boolean);
  return closed.length > 0 && <ForMyFaction faction={me}>{closed.join(" ")}</ForMyFaction>;
}
