import { heroSkill, titleOf } from "@/app/titles";
import PageSeo from "@/components/Seo/PageSeo";
import { cutForSearch, publicRouteSeo } from "@/components/Seo/routeSeo";
import type { ThingAnswer } from "@/game/codexTypes";
import type { Kind } from "@/game/types";
import { textInWords } from "@/game/words";

const ofHeroes: Kind[] = ["heroSkill", "heroSkillTree", "hero"];

/**
 * What the browser and other sites call the page of an entry. A search knows the thing by its page in the encyclopedia, so the address is that
 * of the Codex. A line of the tooltip that is wrong is not for other sites.
 */
export function EntrySeo({ thing }: { thing: ThingAnswer }) {
  const { ref, text, effects = [], whoHas = [], sameName = [] } = thing;
  const isSkill = ref.kind === "ability" && whoHas.some(({ kind }) => kind === "heroSkill") && whoHas.every(({ kind }) => ofHeroes.includes(kind));
  const says = [text ?? [], ...effects.filter(({ really }) => !really).map((line) => line.text)].map(textInWords).filter(Boolean).join(" ");
  return (
    <PageSeo
      title={titleOf(thing, sameName.some((other) => other.ref.kind === ref.kind), isSkill ? heroSkill : undefined)}
      description={cutForSearch(says) || publicRouteSeo.codex.description}
      path={publicRouteSeo.codex.path}
    />
  );
}
