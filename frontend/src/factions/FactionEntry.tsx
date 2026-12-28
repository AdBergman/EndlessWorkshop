import type { ReactNode } from "react";
import { openPopup } from "@/app/usePopup";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { addressOf } from "@/app/addresses";
import { titleId, usePlaceOfAddress } from "@/app/place";
import { Answer, Loading } from "@/game/Answer";
import type { MajorFactionAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { textInWords } from "@/game/words";
import { BigDot } from "./BigDot";
import { FactionNav } from "./FactionNav";
import { LinksOfPage } from "./LinksOfPage";
import { PartOfPage } from "./Part";
import { partsOf } from "./partsOf";
import styles from "./FactionEntry.module.css";

interface KnownProps {
  /** What the list of all factions says about it. It is there first. */
  line: MajorFactionLine;
  factions: MajorFactionLine[];
}

interface FactionEntryProps extends KnownProps {
  /** Where its own answer comes from. */
  path: string;
}

/** Everything about one faction, on one page. What the list says about it stays there when the rest cannot be loaded. */
export function FactionEntry({ path, ...known }: FactionEntryProps) {
  const { ref, summary } = known.line;
  return (
    <main className={`page ${styles.entry}`}>
      {/* The server writes the same ones into the page that it sends: FactionHead.java. */}
      <PageSeo
        title={`${ref.name} | ${publicRouteSeo.factions.title}`}
        description={textInWords(summary).replace(/\s+/g, " ")}
        path={addressOf(ref) ?? ""}
      />
      <Answer
        key={path}
        of={ref.name}
        failed={(tryAgain) => (
          <Entry {...known}>
            <p role="alert">
              Everything else about the {ref.name} could not be loaded. <button onClick={tryAgain}>Try again</button>
            </p>
          </Entry>
        )}
      >
        <LoadedEntry path={path} {...known} />
      </Answer>
    </main>
  );
}

function LoadedEntry({ path, ...known }: FactionEntryProps) {
  const faction = useAnswer<MajorFactionAnswer>(path);
  usePlaceOfAddress(!!faction);
  return (
    <Entry {...known} faction={faction}>
      <Loading of={known.line.ref.name} />
    </Entry>
  );
}

interface EntryProps extends KnownProps {
  faction?: MajorFactionAnswer;
  /** What stands there without the faction. */
  children: ReactNode;
}

function Entry({ line: { ref, difficulty, archetype, variantOf, summary }, factions, faction, children }: EntryProps) {
  const parts = faction ? partsOf(faction, factions.length - 1) : [];
  return (
    <>
      <FactionNav faction={ref} factions={factions} parts={parts.filter((part) => !part.isEmpty)} />
      <article>
        <header className={styles.head}>
          <BigDot faction={ref} />
          <div>
            <p className="kicker">
              {difficulty} · {archetype}
              {variantOf && ` · A version of the ${variantOf.name}`}
            </p>
            <h1 id={titleId} tabIndex={-1}>
              {ref.name}
            </h1>
            <p className={styles.quote}>{faction && `“${faction.quote}”`}</p>
          </div>
          <Play faction={ref} />
        </header>
        <p className={styles.summary}>
          <GameText text={summary} />
        </p>
        {faction ? (
          <LinksOfPage faction={faction}>
            {parts.map((part) => (
              <PartOfPage key={part.id} part={part} />
            ))}
          </LinksOfPage>
        ) : (
          children
        )}
      </article>
    </>
  );
}

/** Sets the faction of My game, and leaves the Era alone. A second press does not take it back, it shows where that is done. */
function Play({ faction: { key, name } }: { faction: Ref }) {
  const [{ faction }, keep] = useMyGame();
  if (faction?.key === key) {
    return (
      <button className={`${styles.play} ${styles.mine}`} onClick={() => openPopup("my-game")}>
        ◆ Your faction
      </button>
    );
  }
  return (
    <button className={styles.play} onClick={() => keep((before) => ({ ...before, faction: { key, name } }))}>
      I play the {name}
    </button>
  );
}
