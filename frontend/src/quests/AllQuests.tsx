import { use } from "react";
import { titleId, usePlaceOfAddress } from "@/app/place";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { FactionDot } from "@/game/FactionDot";
import { load } from "@/game/load";
import type { QuestsAnswer } from "@/game/questTypes";
import { Toolbar } from "@/parts/Toolbar";
import { GroupFolds } from "./GroupFolds";
import { StoryChoice } from "./StoryChoice";
import { StoryLink } from "./StoryLink";
import styles from "./AllQuests.module.css";

/** The way in: the stories of all factions, and the quests that belong to none. */
export const AllQuests = () => (
  <>
    <Answer of="quests">
      <Lists />
    </Answer>
    <PageSeo {...publicRouteSeo.quests} />
  </>
);

function Lists() {
  const { stories, others } = use(load<QuestsAnswer>("/quests"));
  usePlaceOfAddress(true);
  return (
    <>
      <Toolbar>
        <StoryChoice factions={stories.map(({ faction }) => faction)} />
      </Toolbar>
      <section aria-labelledby={titleId} className={styles.lists}>
        <h2 id={titleId} tabIndex={-1}>
          Faction Quests
        </h2>
        <ul className={styles.stories}>
          {stories.map(({ faction, chapters, choices }) => (
            <li key={faction.key}>
              <StoryLink faction={faction}>
                <FactionDot faction={faction} />
                <span>
                  <strong>{faction.name}</strong>
                  <small>{[count(chapters, "chapter"), choices > 0 && count(choices, "choice")].filter(Boolean).join(" · ")}</small>
                </span>
              </StoryLink>
            </li>
          ))}
        </ul>
        <h2>Quests for several factions</h2>
        <GroupFolds quests={others} />
      </section>
    </>
  );
}

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? "" : "s"}`;
