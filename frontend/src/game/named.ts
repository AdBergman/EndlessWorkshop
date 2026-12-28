import type { Ref } from "./types";

/** A thing of the game as the browser keeps it: with its name, so that it can be said before anything is loaded. */
export type Named = Pick<Ref, "key" | "name">;

/** What was kept can be anything. Undefined when it is no name of a thing. */
export function readNamed(kept: unknown): Named | undefined {
  const { key, name } = (kept ?? {}) as Partial<Record<keyof Named, unknown>>;
  return typeof key === "string" && typeof name === "string" && key && name ? { key, name } : undefined;
}
