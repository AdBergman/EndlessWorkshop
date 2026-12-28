import { Navigate } from "react-router-dom";
import { changed, useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { HeroesAnswer } from "@/game/heroTypes";
import { useAnswer, useExtra } from "@/game/load";
import type { ListTab } from "@/game/NothingFound";
import art from "@/parts/art/heroes.webp";
import smallArt from "@/parts/art/heroes-small.webp";
import { Banner } from "@/parts/Banner";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { Equipment } from "./Equipment";
import { heroesFor, majorFactions } from "./heroList";
import { Heroes } from "./Heroes";
import { itemsFor } from "./itemList";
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
  const { heroes } = known;
  // A search counts what it finds in every list.
  const equipment = useExtra<EquipmentAnswer>(params.get("q") ? "/equipment" : undefined);

  const moved = answer && fromLink(params, answer);
  if (moved) return <Navigate to={addressWith(moved)} replace />;

  const view = params.get("view");
  const isSkills = view === "skills";
  const isEquipment = view === "equipment";
  // Heroes come to a faction that somebody plays. Skills are also those of minor factions and of no faction.
  const [faction, heroClass, q] = [params.get("faction"), params.get("class"), params.get("q")];
  const played = isSkills && !majorFactions(heroes).some(({ key }) => key === faction) ? null : faction;
  const lists = [
    { name: "Heroes", one: "hero", many: "heroes", current: !isSkills && !isEquipment, listFor: heroesFor, filters: { faction: played, class: heroClass, q } },
    { name: "Skills", one: "skill", many: "skills", current: isSkills, listFor: skillsFor, filters: { view: "skills", faction, class: heroClass, q } },
    {
      name: "Equipment",
      one: "item",
      many: "items",
      current: isEquipment,
      listFor: (heroes: HeroesAnswer, filters: URLSearchParams) => equipment && itemsFor(equipment, heroes, filters),
      filters: { view: "equipment", faction: played, class: heroClass, q },
    },
  ];
  const tabs = lists.map(({ listFor, filters, ...tab }): ListTab => {
    // The number on the open one is that of the list below it, with all its filters. The others have some of them.
    const address = tab.current ? addressWith({ open: null }) : changed("/heroes", filters);
    const list = answer && q ? listFor(answer, new URLSearchParams(address.split("?")[1])) : undefined;
    return { ...tab, address, found: list?.result.found.length };
  });
  const shared = { answer: known, isThere: answer !== undefined, tabs };
  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs label="Views of the heroes" tabs={tabs} />
      </div>
      {isSkills && <Skills {...shared} />}
      {isEquipment && (
        // Asked for only here, and the other two do without it when it fails.
        <Answer of="equipment">
          <Equipment {...shared} />
        </Answer>
      )}
      {!isSkills && !isEquipment && <Heroes {...shared} />}
    </div>
  );
}
