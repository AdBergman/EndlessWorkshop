import { entryAddress } from "@/app/addresses";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import type { ThingAnswer } from "@/game/codexTypes";
import { textInWords } from "@/game/words";

/** What the browser and other sites call the page of an entry. A line of the tooltip that is wrong is not for other sites. */
export const EntrySeo = ({ thing: { ref, text, effects = [] } }: { thing: ThingAnswer }) => (
  <PageSeo
    title={`${ref.name} | ${publicRouteSeo.codex.title}`}
    description={[text ?? [], ...effects.filter(({ really }) => !really).map((line) => line.text)].map(textInWords).filter(Boolean).join(" ") || publicRouteSeo.codex.description}
    path={entryAddress(ref)}
  />
);
