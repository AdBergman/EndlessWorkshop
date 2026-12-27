/**
 * Every answer under /api/game is asked for once and kept until the page is reloaded: game data does not change while
 * one version of the site runs. Read it with React's use(): `const { units } = use(load<UnitsAnswer>("/units"))`.
 */
const answers = new Map<string, Promise<unknown>>();
const failed = new Set<string>();

/** The question could not be answered. "Try again" may help. */
export class LoadFailed extends Error {}

/** The site was released again since this page was opened. The answer may have another shape, so it is not drawn. */
export class SiteUpdated extends Error {}

export function load<T>(path: string): Promise<T> {
  let answer = answers.get(path);
  if (!answer) {
    answer = ask(path);
    // A failed answer stays, or React would ask again without end. forgetFailed() is the way out.
    answer.catch(() => failed.add(path));
    answers.set(path, answer);
  }
  return answer as Promise<T>;
}

export function forgetFailed(): void {
  failed.forEach((path) => answers.delete(path));
  failed.clear();
}

/** For tests: the next page starts without answers. */
export function forgetAll(): void {
  answers.clear();
  failed.clear();
}

async function ask(path: string): Promise<unknown> {
  // Written into the HTML by the server. The development server does not have it.
  const version = document.documentElement.dataset.version;
  const query = version ? `${path.includes("?") ? "&" : "?"}v=${encodeURIComponent(version)}` : "";
  const response = await fetch(`/api/game${path}${query}`).catch((cause: unknown) => {
    throw new LoadFailed(path, { cause });
  });
  const answered = response.headers.get("X-Site-Version");
  if (version && answered && answered !== version) throw new SiteUpdated(path);
  if (!response.ok) throw new LoadFailed(`${path}: ${response.status}`);
  return response.json().catch((cause: unknown) => {
    throw new LoadFailed(path, { cause });
  });
}
