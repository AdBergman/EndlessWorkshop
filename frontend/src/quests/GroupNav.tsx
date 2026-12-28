import { Link } from "react-router-dom";
import { useExtra } from "@/game/load";
import type { QuestAnswer, QuestGroup, QuestsAnswer } from "@/game/questTypes";
import { SideNav } from "@/parts/SideNav";
import { StepLink } from "./StepLink";
import styles from "./StoryNav.module.css";

const lists: { name: string; groups: QuestGroup[] }[] = [
  { name: "Awakening Quests", groups: ["awakening"] },
  { name: "World Quests", groups: ["curiosity", "hero"] },
  { name: "Pacification Quests", groups: ["village"] },
];

/** The other quests of its kind, beside one that belongs to no story. */
export function GroupNav({ quest }: { quest?: QuestAnswer }) {
  const list = lists.find(({ groups }) => quest?.group && groups.includes(quest.group));
  const quests = useExtra<QuestsAnswer>(list && "/quests");
  return (
    <SideNav
      lists={[
        {
          id: "group",
          label: list?.name ?? "All quests",
          content: (
            <nav aria-label="Quests">
              <Link to="/quests" className={styles.back}>
                ← All quests
              </Link>
              {list && <p className={`kicker ${styles.group}`}>{list.name}</p>}
              <ul>
                {quests?.others
                  .filter(({ group }) => list?.groups.includes(group))
                  .map(({ ref }) => (
                    <li key={ref.key}>
                      <StepLink stop={{ quest: ref }} aria-current={ref.key === quest?.ref.key ? "page" : undefined}>
                        {ref.name}
                      </StepLink>
                    </li>
                  ))}
              </ul>
            </nav>
          ),
        },
      ]}
    />
  );
}
