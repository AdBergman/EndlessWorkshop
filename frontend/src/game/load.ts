import { useCallback, useSyncExternalStore } from "react";

/**
 * Every answer under /api/game is asked for once and kept until the page is reloaded: game data does not change while
 * one version of the site runs. Read it with React's use(): `const { units } = use(load<UnitsAnswer>("/units"))`.
 * A saved build does not change either: `load("/builds/5a1f…")` asks /api/builds.
 */
const answers = new Map<string, Promise<unknown>>();
/** How those that have come turned out. */
const outcomes = new Map<string, { answer: unknown } | { failure: unknown }>();

/** The question could not be answered. "Try again" may help, but not with a 404: there is no such thing. */
export class LoadFailed extends Error {
  status?: number;
}

/** The site was released again since this page was opened. The answer may have another shape, so it is not drawn. */
export class SiteUpdated extends Error {}

export function load<T>(path: string): Promise<T> {
  let answer = answers.get(path);
  if (!answer) {
    answer = ask(path);
    // A failed answer stays, or React would ask again without end. tryAgain() is the way out.
    answer.then(
      (value) => {
        outcomes.set(path, { answer: value });
        // use() looks for these two. Without them it shows "Loading" even for what is already there.
        Object.assign(answer!, { status: "fulfilled", value });
      },
      (failure) => outcomes.set(path, { failure }),
    );
    answers.set(path, answer);
  }
  return answer as Promise<T>;
}

/**
 * For a page that is already of use while its answer is on the way: undefined until then. The page stays as it is when
 * the answer comes, with everything a reader has typed. A failure goes to the Answer around it, as with use().
 */
export function useAnswer<T>(path: string): T | undefined {
  const tellWhenDone = useCallback(
    (onDone: () => void) => {
      load(path).then(onDone, onDone);
      return () => undefined;
    },
    [path],
  );
  const outcome = useSyncExternalStore(tellWhenDone, () => outcomes.get(path));
  if (outcome && "failure" in outcome) throw outcome.failure;
  return outcome?.answer as T | undefined;
}

/**
 * For what a page can do without: undefined while it is on the way, when it has failed, and when nothing is asked for. The
 * next one who needs it asks again.
 */
export function useExtra<T>(path: string | undefined): T | undefined {
  const tellWhenDone = useCallback(
    (onDone: () => void) => {
      // A moment later, so that a list that cannot do without it still hears of the failure.
      if (path) load(path).then(onDone, () => setTimeout(() => forgetUnlessShown(path)));
      return () => undefined;
    },
    [path],
  );
  const outcome = useSyncExternalStore(tellWhenDone, () => (path ? outcomes.get(path) : undefined));
  return outcome && "answer" in outcome ? (outcome.answer as T) : undefined;
}

/**
 * As useExtra, for a page that says when it has failed. It says so in an Answer of its own: that has "Try again", and this
 * then asks again. Who leaves the page and needs the answer elsewhere asks again too.
 */
export function useExtraOrFailure<T>(path: string | undefined): { answer?: T; hasFailed: boolean } {
  const tellWhenDone = useCallback(
    (onDone: () => void) => {
      const ask = () => {
        if (path) load(path).then(onDone, onDone);
        onDone();
      };
      ask();
      const stop = whenTriedAgain(ask);
      if (path) shownBy.set(path, (shownBy.get(path) ?? 0) + 1);
      return () => {
        stop();
        if (!path) return;
        shownBy.set(path, shownBy.get(path)! - 1);
        if (hasFailed(path)) forgetUnlessShown(path);
      };
    },
    [path],
  );
  const outcome = useSyncExternalStore(tellWhenDone, () => (path ? outcomes.get(path) : undefined));
  if (!outcome) return { hasFailed: false };
  return "answer" in outcome ? { answer: outcome.answer as T, hasFailed: false } : { hasFailed: true };
}

/** How many places on the page say of an answer whether it has failed. Forgotten under them, it would look as if it were still on its way. */
const shownBy = new Map<string, number>();

const whatToTryAgain = new Set<() => void>();

/** One "Try again" is meant for everything on the page that has failed, wherever it stands. */
export function tryAgain(): void {
  failedPaths().forEach(forget);
  whatToTryAgain.forEach((ask) => ask());
}

export function whenTriedAgain(ask: () => void): () => void {
  whatToTryAgain.add(ask);
  return () => void whatToTryAgain.delete(ask);
}

/** The next one who needs what has failed asks again. */
export function forgetFailed(): void {
  failedPaths().forEach(forgetUnlessShown);
}

const hasFailed = (path: string) => "failure" in (outcomes.get(path) ?? {});

const failedPaths = () => [...outcomes.keys()].filter(hasFailed);

function forgetUnlessShown(path: string): void {
  if (!shownBy.get(path)) forget(path);
}

function forget(path: string): void {
  answers.delete(path);
  outcomes.delete(path);
}

/** For tests: the next page starts without answers. */
export function forgetAll(): void {
  answers.clear();
  outcomes.clear();
  shownBy.clear();
}

async function ask(path: string): Promise<unknown> {
  // Written into the HTML by the server. The development server does not have it.
  const version = document.documentElement.dataset.version;
  const query = version ? `${path.includes("?") ? "&" : "?"}v=${encodeURIComponent(version)}` : "";
  const place = path.startsWith("/builds/") ? "/api" : "/api/game";
  const response = await fetch(`${place}${path}${query}`).catch((cause: unknown) => {
    throw new LoadFailed(path, { cause });
  });
  const answered = response.headers.get("X-Site-Version");
  if (version && answered && answered !== version) throw new SiteUpdated(path);
  if (!response.ok) throw Object.assign(new LoadFailed(`${path}: ${response.status}`), { status: response.status });
  return response.json().catch((cause: unknown) => {
    throw new LoadFailed(path, { cause });
  });
}
