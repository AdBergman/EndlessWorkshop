import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import { Hint } from "@/parts/Hint";
import { Answer } from "./Answer";
import { EffectLines, GameText } from "./GameText";
import { LinkOnThisPage } from "./LinkOnThisPage";
import { load } from "./load";
import type { Preview, Ref } from "./types";

/** The name of a thing, with a preview, as a link to where it opens. */
export function ThingLink({ thing, children = thing.name }: { thing: Ref; children?: ReactNode }) {
  const from = useWhereFrom();
  const usual = (
    <Link to={addressOf(thing)} state={{ thing, from } satisfies StepToThing}>
      {children}
    </Link>
  );
  return <Hint content={<ThingPreview thing={thing} />}>{use(LinkOnThisPage)(thing, children) ?? usual}</Hint>;
}

function ThingPreview({ thing }: { thing: Ref }) {
  return (
    <>
      <strong>{thing.name}</strong>
      <Answer of="preview" failed={<p className="muted">No preview at the moment.</p>}>
        <PreviewContent thing={thing} />
      </Answer>
    </>
  );
}

function PreviewContent({ thing }: { thing: Ref }) {
  const preview = use(load<Preview>(`/things/${encodeURIComponent(thing.key)}/preview`));
  return (
    <>
      {preview.faction && <p className="muted">{preview.faction.name}</p>}
      {preview.text && (
        <p>
          <GameText text={preview.text} />
        </p>
      )}
      <EffectLines effects={preview.effects} never={preview.never} />
    </>
  );
}
