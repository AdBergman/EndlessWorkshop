import { Fragment } from "react";
import { PlaceLink } from "@/app/PlaceLink";
import type { FactionTrait } from "@/game/factionTypes";
import { answerInWords, wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { Source } from "@/game/types";

interface WaysProps {
  sources: Source[];
  /** Those of the faction. They stand on this page. */
  traits?: FactionTrait[];
}

/** "Quest New Dawn, if you choose Pious". Two quests of the same name are one way for a reader. */
export function Ways({ sources, traits = [] }: WaysProps) {
  const nameOf = ({ way, from, name = from?.name, answer }: Source) => `${way} ${name} ${answer}`;
  const once = sources.filter((source, index) => sources.findIndex((other) => nameOf(other) === nameOf(source)) === index);
  return once.map((source, index) => (
    <Fragment key={index}>
      {index > 0 && ", "}
      {wayOf(source)}
      {(source.from ?? source.name) && " "}
      <Name source={source} traits={traits} />
      {source.answer && `, ${answerInWords(source)}`}
      {source.era && `, Era\u00a0${source.era}`}
      {source.sometimes && ", in some versions of it"}
      {source.opens === "research" && ", then it can be researched"}
    </Fragment>
  ));
}

function Name({ source: { from, name }, traits }: { source: Source; traits: FactionTrait[] }) {
  if (!from) return name;
  if (traits.some(({ ref }) => ref.key === from.key)) return <PlaceLink id="traits">{from.name}</PlaceLink>;
  return <ThingLink thing={from} />;
}
