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
import { WithoutPreviews } from "./WithoutPreviews";

/** The name of a thing, with a preview, as a link to where it opens. */
export function ThingLink({ thing, children = thing.name }: { thing: Ref; children?: ReactNode }) {
  const from = useWhereFrom();
  const usual = (
    <Link to={addressOf(thing)} state={{ thing, from } satisfies StepToThing}>
      {children}
    </Link>
  );
  const link = use(LinkOnThisPage)(thing, children) ?? usual;
  return use(WithoutPreviews) ? link : <Hint content={<ThingPreview thing={thing} />}>{link}</Hint>;
}

export function ThingPreview({ thing }: { thing: Ref }) {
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
      <p className="muted">{[preview.is, preview.faction?.name].filter(Boolean).join(" · ")}</p>
      {preview.text && (
        <p>
          <GameText text={preview.text} />
        </p>
      )}
      <EffectLines effects={preview.effects} never={preview.never} />
      {preview.from && <p className="muted">{preview.from}</p>}
    </>
  );
}
