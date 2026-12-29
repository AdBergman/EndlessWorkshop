import { useRef, useState } from "react";
import type { Plan } from "@/game/plan/keptPlans";
import { copyText } from "@/parts/copyText";
import { LinkNews } from "@/parts/LinkNews";
import { addressOfShared, linkedOf, save, TooMany, useLinks } from "./links";

/** What came of it. */
interface News {
  words: string;
  /** The plan as it was at the press. */
  of: Plan;
  /** A link was made. */
  isMade?: true;
  isMaking?: true;
  canTryAgain?: true;
  /** For the reader to copy, when the browser did not. */
  link?: string;
}

/** Saves the plan on the server and copies the address under which everybody can open it. */
export function CopyLink({ plan }: { plan: Plan }) {
  const { linkTo, remember } = useLinks();
  const [news, setNews] = useState<News>();
  const button = useRef<HTMLButtonElement>(null);
  // What was said is about the plan as it was. While a link is being made, there is more to come.
  const content = linkedOf(plan);
  const [lastContent, setLastContent] = useState(content);
  if (content !== lastContent) {
    setLastContent(content);
    if (!news?.isMaking) setNews(undefined);
  }

  const copyLink = async () => {
    if (news?.isMaking) return;
    const say = (words: string, more?: Partial<News>) => setNews({ words, of: plan, ...more });
    if (plan.technologies.length === 0) return say("Nothing is planned yet, so there is nothing to share.");
    say("Making the link", { isMaking: true });
    const known = linkTo(plan);
    const saving = known ? Promise.resolve(known) : save(plan);
    const copying = copyText(saving.then((uuid) => addressOfShared(uuid, plan)));
    try {
      const uuid = await saving;
      if (!known) remember(uuid, plan);
      if (await copying) say("Link copied.", { isMade: true });
      else say("Your browser did not copy the link, so here it is.", { isMade: true, link: addressOfShared(uuid, plan) });
    } catch (error) {
      if (error instanceof TooMany) say(error.message);
      else say("The link could not be made. Your plan is still here.", { canTryAgain: true });
    }
  };

  return (
    <>
      <button ref={button} onClick={copyLink}>
        Copy link
      </button>
      <LinkNews link={news?.link} label="Link to this plan">
        {news?.words}
        {news?.isMade && ` ${whatItOpens(news.of, plan)}`}
        {news?.canTryAgain && (
          <button
            onClick={() => {
              // This one goes away, and the keyboard with it.
              button.current?.focus();
              void copyLink();
            }}
          >
            Try again
          </button>
        )}
      </LinkNews>
    </>
  );
}

/** The plan can have changed while the link was being made, and the reader can have opened another. */
function whatItOpens(shared: Plan, now: Plan): string {
  if (shared.id !== now.id) return `It opens “${shared.name}”, not the plan you see now.`;
  if (linkedOf(shared) !== linkedOf(now)) return "It opens the plan as it was before you changed it: copy it again for the new one.";
  return "It keeps this order. Later changes need a new link.";
}
