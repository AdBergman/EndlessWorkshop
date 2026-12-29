import { entryAddress } from "@/app/addresses";
import { heroSkill, titleOf } from "@/app/titles";
import PageSeo from "@/components/Seo/PageSeo";
import { cutForSearch, publicRouteSeo } from "@/components/Seo/routeSeo";
import type { ThingAnswer } from "@/game/codexTypes";
import type { Kind, Text } from "@/game/types";
import { textInWords } from "@/game/words";

const ofHeroes: Kind[] = ["heroSkill", "heroSkillTree", "hero"];

/**
 * What the browser and other sites call the page of an entry. The server has sent the same: EntryHeading.java. A line of the tooltip that is wrong
 * is not for other sites.
 */
export function EntrySeo({ thing }: { thing: ThingAnswer }) {
  const { ref, text = [], effects = [], lore = [], whoHas = [], sameName = [] } = thing;
  const isSkill = ref.kind === "ability" && whoHas.some(({ kind }) => kind === "heroSkill") && whoHas.every(({ kind }) => ofHeroes.includes(kind));
  const says = sentences([text, ...effects.filter(({ really }) => !really).map((line) => line.text)]) || sentences([lore]);
  return (
    <PageSeo
      title={titleOf(thing, sameName.some((other) => other.ref.kind === ref.kind), isSkill ? heroSkill : undefined)}
      description={cutForSearch(says) || publicRouteSeo.codex.description}
      path={entryAddress(ref)}
    />
  );
}

const sentences = (says: Text[]) =>
  says
    .map((text) => textInWords(text).replace(/\s+/g, " "))
    .filter(Boolean)
    .map((words) => (/[.:!?…]$/.test(words) ? words : `${words}.`))
    .join(" ");
