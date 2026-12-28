import { Navigate } from "react-router-dom";
import { changed, useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { HeroesAnswer } from "@/game/heroTypes";
import { useAnswer } from "@/game/load";
import type { ListTab } from "@/game/NothingFound";
import art from "@/parts/art/heroes.webp";
import smallArt from "@/parts/art/heroes-small.webp";
import { Banner } from "@/parts/Banner";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { heroesFor, majorFactions } from "./heroList";
import { Heroes } from "./Heroes";
import { fromLink, skillsFor } from "./skillList";
import { Skills } from "./Skills";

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
  const { params, addressWith } = useAddress();
  const known = answer ?? nothingYet;
  const { heroes, skills, trees } = known;

  const moved = fromLink(params, heroes, skills, trees);
  if (moved) return <Navigate to={addressWith(moved)} replace />;

  const isSkills = params.get("view") === "skills";
  // Heroes come to a faction that somebody plays. Skills are also those of minor factions and of no faction.
  const [faction, heroClass, q] = [params.get("faction"), params.get("class"), params.get("q")];
  const played = isSkills && !majorFactions(heroes).some(({ key }) => key === faction) ? null : faction;
  const lists = [
    { name: "Heroes", one: "hero", many: "heroes", current: !isSkills, listFor: heroesFor, filters: { faction: played, class: heroClass, q } },
    { name: "Skills", one: "skill", many: "skills", current: isSkills, listFor: skillsFor, filters: { view: "skills", faction, class: heroClass, q } },
  ];
  const tabs = lists.map(({ listFor, filters, ...tab }): ListTab => {
    const address = changed("/heroes", filters);
    const { result } = listFor(known, new URLSearchParams(address.split("?")[1]));
    return { ...tab, address, found: answer && q ? result.found.length : undefined };
  });
  const shared = { answer: known, isThere: answer !== undefined, tabs };
  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs label="Views of the heroes" tabs={tabs} />
      </div>
      {isSkills ? <Skills {...shared} /> : <Heroes {...shared} />}
    </div>
  );
}
