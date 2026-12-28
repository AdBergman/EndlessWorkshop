import { Navigate } from "react-router-dom";
import { changed, useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { HeroesAnswer } from "@/game/heroTypes";
import { useAnswer } from "@/game/load";
import art from "@/parts/art/heroes.webp";
import smallArt from "@/parts/art/heroes-small.webp";
import { Banner } from "@/parts/Banner";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { Equipment } from "./Equipment";
import { majorFactions } from "./heroList";
import { Heroes } from "./Heroes";
import { fromLink } from "./skillList";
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

  const view = params.get("view");
  const isSkills = view === "skills";
  const isEquipment = view === "equipment";
  // Heroes come to a faction that somebody plays. Skills are also those of minor factions and of no faction.
  const [faction, heroClass] = [params.get("faction"), params.get("class")];
  const played = isSkills && !majorFactions(heroes).some(({ key }) => key === faction) ? null : faction;
  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="Views of the heroes"
          tabs={[
            { name: "Heroes", address: changed("/heroes", { faction: played, class: heroClass }), current: !isSkills && !isEquipment },
            { name: "Skills", address: changed("/heroes", { view: "skills", faction, class: heroClass }), current: isSkills },
            { name: "Equipment", address: changed("/heroes", { view: "equipment", faction: played, class: heroClass }), current: isEquipment },
          ]}
        />
      </div>
      {isSkills && <Skills answer={known} isThere={answer !== undefined} />}
      {isEquipment && (
        // Asked for only here, and the other two do without it when it fails.
        <Answer of="equipment">
          <Equipment answer={known} isThere={answer !== undefined} />
        </Answer>
      )}
      {!isSkills && !isEquipment && <Heroes answer={known} isThere={answer !== undefined} />}
    </div>
  );
}
