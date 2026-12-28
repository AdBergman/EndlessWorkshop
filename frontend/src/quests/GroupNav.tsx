import { Link } from "react-router-dom";
import { useExtra } from "@/game/load";
import type { QuestAnswer, QuestsAnswer } from "@/game/questTypes";
import { SideNav } from "@/parts/SideNav";
import { groups, questsOf, stepInWords } from "./groups";
import { useQuestInView } from "./partInBook";
import { StepLink } from "./StepLink";
import styles from "./StoryNav.module.css";

/** The other quests of its kind, beside one that belongs to no story. */
export function GroupNav({ quest }: { quest?: QuestAnswer }) {
  const group = groups.find(({ of }) => quest?.group && of.includes(quest.group));
  const answer = useExtra<QuestsAnswer>(group && "/quests");
  const quests = group && answer ? questsOf(group, answer.others) : [];
  const here = useQuestInView([...(quest ? [quest.ref] : []), ...quests.map(({ ref }) => ref)]);
  return (
    <SideNav
      lists={[
        {
          id: "group",
          label: group?.name ?? "All quests",
          content: (
            <nav aria-label="Quests">
              <Link to={`/quests${group && quest ? `#${quest.ref.key}` : ""}`} className={styles.back}>
                ← All quests
              </Link>
              {group && <p className={`kicker ${styles.group}`}>{group.name}</p>}
              <ul>
                {quests.map((one) => {
                  const step = stepInWords(one, quests);
                  return (
                    <li key={one.ref.key}>
                      <StepLink stop={{ quest: one.ref }} aria-current={one.ref.key === here.key ? "page" : undefined}>
                        <span>
                          {one.ref.name} {step && <small>{step}</small>}
                        </span>
                      </StepLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ),
        },
      ]}
    />
  );
}
