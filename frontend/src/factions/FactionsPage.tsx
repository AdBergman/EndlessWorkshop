import { use } from "react";
import { useParams } from "react-router-dom";
import { Answer } from "@/game/Answer";
import type { FactionsAnswer } from "@/game/factionTypes";
import { load } from "@/game/load";
import { TitleLine } from "@/parts/TitleLine";
import { FactionIndex } from "./FactionIndex";
import { MajorEntry } from "./MajorEntry";
import { MinorEntry } from "./minor/MinorEntry";
import { tabsAt } from "./views";
import styles from "./FactionIndex.module.css";

/** All factions, or the one of the address. */
export default function FactionsPage() {
  const { key } = useParams();
  if (!key) return <FactionIndex />;
  return (
    <Answer
      of="factions"
      failed={(tryAgain) => (
        <main className="page">
          <TitleLine title="Factions" tabs={tabsAt()} />
          <p role="alert" className={styles.failed}>
            The factions could not be loaded. <button onClick={tryAgain}>Try again</button>
          </p>
        </main>
      )}
    >
      <OneFaction factionKey={key} />
    </Answer>
  );
}

const pathOf = (key: string) => `/factions/${encodeURIComponent(key)}`;

function OneFaction({ factionKey }: { factionKey: string }) {
  const path = pathOf(factionKey);
  // Asked for at the same time as the list, not after it.
  void load(path);
  const answer = use(load<FactionsAnswer>("/factions"));
  const { major, minor } = answer;
  const isIt = ({ ref }: { ref: { key: string } }) => ref.key === factionKey;
  const majorLine = major.find(isIt);
  // The page of a version compares it with the original.
  if (majorLine?.variantOf) void load(pathOf(majorLine.variantOf.key));
  if (majorLine) return <MajorEntry line={majorLine} path={path} factions={major} />;
  const minorLine = minor.find(isIt);
  if (minorLine) return <MinorEntry line={minorLine} path={path} answer={answer} />;
  // The keys of the minor factions begin with another word than those of the major ones.
  const kindOf = (key: string) => key.split("_")[0];
  const isMinor = minor.some(({ ref }) => kindOf(ref.key) === kindOf(factionKey));
  return <FactionIndex isMinor={isMinor} notice={`No ${isMinor ? "minor " : ""}faction has this address. These are all of them:`} />;
}
