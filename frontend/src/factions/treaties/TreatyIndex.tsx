import { useAddress } from "@/app/useAddress";
import { PageIsThere } from "@/components/Seo/PageSeo";
import { AboutAmounts } from "@/game/AboutAmounts";
import type { TreatiesAnswer, Treaty } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { NothingFound } from "@/game/NothingFound";
import { Opened } from "@/game/Opened";
import { SearchNotes } from "@/game/SearchNotes";
import { TakeAlong } from "@/game/TakeAlong";
import { Waiting } from "@/game/Waiting";
import { numberInWords } from "@/game/words";
import { Filtered } from "@/parts/Filtered";
import { Notes } from "@/parts/HowItWorks";
import { SearchBox } from "@/parts/Toolbar";
import { useOpened } from "@/parts/useOpened";
import { ForMyFaction } from "../ForMyFaction";
import type { ViewProps } from "../views";
import { TreatyDetails } from "./TreatyDetails";
import { canBeDeclaredTo, findTreaties, whens, whyNever } from "./treatyList";
import { TreatyTable } from "./TreatyTable";
import { closedInWords, discountsInWords, forEveryPrice, sharedByPrices } from "./words";

const path = "/treaties";
const nothingYet: TreatiesAnswer = { treaties: [], discounts: [], lowestOpinion: 0, highestOpinion: 0 };

/** What two empires can agree on, or declare to each other. */
export function TreatyIndex({ tabs }: ViewProps) {
  const { params, go, filterBy } = useAddress();
  const { answer } = useExtraOrFailure<TreatiesAnswer>(path);
  const { treaties } = answer ?? nothingYet;
  const opened = useOpened(answer && treaties);
  const { shown, gone } = opened;
  const [question, when] = [params.get("q") ?? "", params.get("when")];
  const result = findTreaties(answer ?? nothingYet, question, when);
  const { found } = result;
  const shared = sharedByPrices(treaties);
  return (
    <Filtered
      title={!answer ? "Treaties" : `${found.length < treaties.length ? `${found.length} of ${treaties.length}` : treaties.length} treaties`}
      tabs={tabs}
      search={
        <SearchBox
          label="Search treaties by name or effect"
          example="Name or effect: Science"
          value={question}
          onChange={(q) => filterBy({ q })}
        />
      }
      filters={[
        {
          name: "when",
          title: "Kind",
          note: "Both sides sign a treaty. One side alone makes a declaration.",
          options: whens.map(({ value, title }) => ({ value, name: title })),
          count: (value) => findTreaties(answer ?? nothingYet, question, value).found.length,
        },
      ]}
      isWaiting={!answer}
      others={[{ name: "q", words: question && `“${question}”` }]}
      onReset={() => filterBy({ q: null, when: null })}
      whole={<TakeAlong name="treaties" table="Treaties" />}
    >
      {answer && <PageIsThere />}
      <NeverYours treaties={treaties} />
      {answer && <SearchNotes result={result} inside="here" all="treaties" onShowMore={() => go({ when: null })} />}
      <TreatyTable
        treaties={treaties}
        found={found}
        openKey={shown?.ref.key}
        onOpen={opened.open}
        opened={
          <Opened kind="Treaty" opened={opened} inPlaces={2}>
            {answer && shown && <TreatyDetails key={shown.ref.key} treaty={shown} answer={answer} sharedChanges={shared.changes} />}
            {gone && <p>The treaty of this address is not in the game any more. These are all of today.</p>}
          </Opened>
        }
        empty={
          answer ? (
            <NothingFound question={question} onWithoutFilters={when ? () => filterBy({ when: null }) : undefined} />
          ) : (
            <Waiting path={path} of="treaties" />
          )
        }
      />
      {answer && <EveryPrice answer={answer} />}
      <AboutAmounts things={treaties} />
    </Filtered>
  );
}

function NeverYours({ treaties }: { treaties: Treaty[] }) {
  const [{ faction }] = useMyGame();
  const never = treaties.filter((treaty) => whyNever(treaty, faction).length > 0);
  if (!faction || never.length === 0) return null;
  return (
    <ForMyFaction faction={faction}>
      {closedInWords(treaties.length, never.length, never.filter((treaty) => canBeDeclaredTo(treaty, faction)).length)}
    </ForMyFaction>
  );
}

/** Under the table: what holds for all prices. */
function EveryPrice({ answer: { treaties, discounts } }: { answer: TreatiesAnswer }) {
  const { changes, most, paidIn } = sharedByPrices(treaties);
  const cheaper = discountsInWords(discounts, treaties);
  return (
    <Notes>
      <p>
        Prices at Normal speed, before discounts, at a public opinion of 0. In a price, public opinion is what your people think of the other empire.
      </p>
      {changes.map((change) => (
        <p key={change}>{forEveryPrice(change)}</p>
      ))}
      {most !== undefined && (
        <p>
          At Normal speed none goes above {numberInWords(most)} {paidIn}.
        </p>
      )}
      {cheaper.length > 0 && (
        <div>
          Discounts:
          {cheaper.map((text, index) => (
            <div key={index}>
              <GameText text={text} />
            </div>
          ))}
        </div>
      )}
    </Notes>
  );
}
