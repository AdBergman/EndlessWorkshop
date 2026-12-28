import { Answer } from "@/game/Answer";
import type { HeroesAnswer } from "@/game/heroTypes";
import { useAnswer } from "@/game/load";
import art from "@/parts/art/heroes.webp";
import smallArt from "@/parts/art/heroes-small.webp";
import { Banner } from "@/parts/Banner";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { Heroes } from "./Heroes";

export default function HeroesPage() {
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Characters" title="Heroes" art={art} smallArt={smallArt} />
      <Answer of="heroes">
        <OpenTab />
      </Answer>
    </main>
  );
}

const nothingYet: HeroesAnswer = {
  heroes: [],
  classes: [],
  attributes: [],
  traits: [],
  councilorEffects: [],
  abilities: [],
  trees: [],
  skills: [],
  hirePrices: null,
  rules: { drafts: null, mercenaries: { needs: null, level: null, upkeep: null }, seats: null, seatChange: null, havenLevel: null },
};

function OpenTab() {
  const answer = useAnswer<HeroesAnswer>("/heroes");
  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs label="Views of the heroes" tabs={[{ name: "Heroes", address: "/heroes", current: true }]} />
      </div>
      <Heroes answer={answer ?? nothingYet} isThere={answer !== undefined} />
    </div>
  );
}
