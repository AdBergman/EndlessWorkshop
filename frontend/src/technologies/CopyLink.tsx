import { useRef, useState } from "react";
import styles from "./CopyLink.module.css";
import type { Plan } from "./keptPlans";
import { addressOfShared, contentOf, save, TooMany, useLinks } from "./links";

/** What came of it. */
interface News {
  words: string;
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
  // What was said is about the plan as it was.
  const content = contentOf(plan);
  const [lastContent, setLastContent] = useState(content);
  if (content !== lastContent) {
    setLastContent(content);
    setNews(undefined);
  }

  const copyLink = async () => {
    if (news?.isMaking) return;
    if (plan.technologies.length === 0) return setNews({ words: "Nothing is planned yet, so there is nothing to share." });
    setNews({ words: "Making the link", isMaking: true });
    const known = linkTo(plan);
    const saving = known ? Promise.resolve(known) : save(plan);
    const copying = copy(saving.then(addressOfShared));
    try {
      const uuid = await saving;
      if (!known) remember(uuid, plan);
      if (await copying) setNews({ words: "Link copied. It keeps this order; later changes need a new link." });
      else setNews({ words: "Your browser did not copy the link. Here it is:", link: addressOfShared(uuid) });
    } catch (error) {
      if (error instanceof TooMany) setNews({ words: error.message });
      else setNews({ words: "The link could not be made. Your plan is still here.", canTryAgain: true });
    }
  };

  return (
    <>
      <button ref={button} onClick={copyLink}>
        Copy link
      </button>
      <div role="status" className={styles.news}>
        {news?.words}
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
        {news?.link && (
          <input readOnly aria-label="Link to this plan" value={news.link} autoFocus onFocus={(event) => event.target.select()} />
        )}
      </div>
    </>
  );
}

/** False when the browser does not allow it. */
async function copy(text: Promise<string>): Promise<boolean> {
  try {
    // Safari allows it only at the press itself, so it gets the promise of the text at once.
    const blob = text.then((words) => new Blob([words], { type: "text/plain" }));
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    return true;
  } catch {
    return false;
  }
}
