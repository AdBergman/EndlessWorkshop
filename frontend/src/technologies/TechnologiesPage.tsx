import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { playerOf } from "@/game/buildings/forPlayer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { readEra } from "@/game/eras";
import { yieldsToChoose } from "@/game/helpsWith";
import { useAnswer, useExtra, useExtraOrFailure } from "@/game/load";
import type { Named } from "@/game/named";
import type { TechnologiesAnswer } from "@/game/technologyTypes";
import type { InfoAnswer, YieldKind } from "@/game/types";
import { useLater } from "@/parts/useLater";
import { useOpened } from "@/parts/useOpened";
import { Research } from "./Research";
import { factionsOf, inPageOrder, needs, type Filters } from "./technologyList";
import styles from "./TechnologiesPage.module.css";
import type { Question } from "./whatHelps";

export default function TechnologiesPage() {
  return (
    <main className="page">
      <Answer of="technologies" title="Technologies">
        <Technologies />
      </Answer>
    </main>
  );
}

// What an open row says: most readers look at the list first.
const loadDetails = () => import("./OpenedTechnology");

const buildings = "/cities";
const nothingYet: TechnologiesAnswer = { technologies: [], priceLists: [], eras: [] };

function Technologies() {
  const answer = useAnswer<TechnologiesAnswer>("/technologies");
  // What the buildings do that a technology opens. The page stands without it.
  const { answer: cities, hasFailed } = useExtraOrFailure<CitiesAnswer>(answer && buildings);
  const info = useExtra<InfoAnswer>("/info");
  const { params } = useAddress();
  const known = answer ?? nothingYet;
  const technologies = inPageOrder(known.technologies);
  const factions = factionsOf(technologies, info);
  const faction = factions.find(({ key }) => key === params.get("faction"));
  const player = playerOf(faction, cities?.districts ?? []);
  const ask = (kind: YieldKind): Question => ({ kind, player, cities });
  const helps = yieldsToChoose.find((kind) => kind === params.get("helps") && !faction?.noUseFor.includes(kind));
  const filters: Filters = {
    q: params.get("q") ?? "",
    field: params.get("field") ?? "",
    faction,
    isOwn: faction !== undefined && params.has("own"),
    era: readEra(params.get("era")),
    needs: needs.find(({ value }) => value === params.get("needs"))?.value,
    question: helps && ask(helps),
  };
  const opened = useOpened(answer && technologies);
  const { shown } = opened;
  const Details = useLater(loadDetails, answer !== undefined)?.OpenedTechnology;
  const open = (technology: Named) => opened.open(technology.key);
  const notice = (
    <>
      {/* Old links to one lead here. */}
      {params.has("share") && <p className={`muted ${styles.notice}`}>Saved plans are gone since version 2.0.</p>}
      {answer && (
        <Answer
          of="buildings"
          failed={(tryAgain) => (
            <p role="alert" className={styles.notice}>
              The effects of the buildings could not be loaded. {helps && "Only the technologies' own effects are searched. "}
              <button onClick={tryAgain}>Try again</button>
            </p>
          )}
        >
          <Buildings />
        </Answer>
      )}
    </>
  );
  return (
    <Research
      {...known}
      technologies={technologies}
      // An answer without the buildings would be too short.
      isThere={answer !== undefined && !(helps && !cities && !hasFailed)}
      factions={factions}
      filters={filters}
      ask={ask}
      openKey={shown?.ref.key}
      onOpen={open}
      opened={(rows) =>
        Details && (
          <Details
            {...{ opened, technologies, cities, factions, faction }}
            said={shown && rows.includes(shown) ? "everything" : undefined}
            note="Outside the current filters"
          />
        )
      }
      notice={notice}
    />
  );
}

/** Only tells the Answer around it when they could not be loaded. The page goes on without them. */
function Buildings() {
  useAnswer(buildings);
  return null;
}
